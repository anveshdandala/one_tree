import asyncio
import io
import os
from pathlib import Path
from typing import Optional

import psycopg2
import pymupdf
import requests
from psycopg2.extras import RealDictCursor, execute_values

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

_BASE_DIR = Path(__file__).resolve().parents[2]
if load_dotenv is not None:
    for _env_path in (
        _BASE_DIR / "services" / ".env",
        _BASE_DIR / "one_tree_be" / ".env",
        _BASE_DIR / ".env",
    ):
        if _env_path.exists():
            load_dotenv(_env_path, override=False)


def get_database_url() -> str:
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not configured for file processor worker.")
    return database_url


def simple_token_splitter(text: str, max_chars: int = 2000) -> list[str]:
    return [text[i : i + max_chars] for i in range(0, len(text), max_chars) if text[i : i + max_chars].strip()]


def build_node_summary(node_content: Optional[str], file_texts: list[str]) -> Optional[str]:
    """Combine raw node text content and extracted text from processed files."""
    parts: list[str] = []
    if node_content and node_content.strip():
        parts.append(node_content.replace("\r\n", "\n").strip())

    for text in file_texts:
        if text and text.strip():
            parts.append(text.replace("\r\n", "\n").strip())

    return "\n\n".join(parts) if parts else None


def update_node_summary_in_cursor(cursor, node_id: str) -> Optional[str]:
    """Recompute and persist nodes.summary from node content and PROCESSED file chunks."""
    cursor.execute("SELECT content FROM nodes WHERE id = %s", (node_id,))
    node_row = cursor.fetchone()
    if not node_row:
        return None

    node_content = node_row[0]

    cursor.execute(
        """
        SELECT f.id, c.content
        FROM files f
        JOIN chunks c ON c."fileId" = f.id
        WHERE f."nodeId" = %s AND f.status = 'PROCESSED'
        ORDER BY f."createdAt" ASC, c."chunkIndex" ASC
        """,
        (node_id,),
    )

    chunks_by_file: dict[str, list[str]] = {}
    for file_id, chunk_content in cursor.fetchall():
        chunks_by_file.setdefault(file_id, []).append(chunk_content)

    file_texts = ["".join(file_chunks) for file_chunks in chunks_by_file.values()]
    summary = build_node_summary(node_content, file_texts)

    cursor.execute(
        'UPDATE nodes SET summary = %s, "updatedAt" = NOW() WHERE id = %s',
        (summary, node_id),
    )
    return summary


def claim_pending_file_for_node(node_id: str) -> Optional[dict]:
    """Atomically claim the oldest PENDING file under the given node."""
    conn = psycopg2.connect(get_database_url())
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(
                """
                UPDATE files
                SET status = 'PROCESSING'
                WHERE id = (
                    SELECT id
                    FROM files
                    WHERE "nodeId" = %s AND status = 'PENDING'
                    ORDER BY "createdAt" ASC
                    LIMIT 1
                    FOR UPDATE SKIP LOCKED
                )
                RETURNING id, "nodeId", filename, "cloudUrl"
                """,
                (node_id,),
            )
            file_record = cursor.fetchone()
        conn.commit()
        return dict(file_record) if file_record else None
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def process_file_sync(file_record: dict) -> int:
    """Download a PDF, extract and chunk text, persist chunks, update node summary, and mark status."""
    file_id = file_record["id"]
    node_id = file_record.get("nodeId")
    cloud_url = file_record["cloudUrl"]
    database_url = get_database_url()

    print(f"Starting background processing: fileId={file_id}, nodeId={node_id}", flush=True)

    try:
        response = requests.get(cloud_url, timeout=30)
        if response.status_code != 200:
            raise RuntimeError(f"Failed to download from cloud URL: HTTP {response.status_code}")

        with pymupdf.open(stream=io.BytesIO(response.content), filetype="pdf") as doc:
            full_text = "\n".join(page.get_text() for page in doc)

        if not full_text.strip():
            raise ValueError("PDF contains no extractable text")

        chunks = simple_token_splitter(full_text)
        if not chunks:
            raise ValueError("PDF produced no non-empty chunks")

        conn = psycopg2.connect(database_url)
        try:
            with conn.cursor() as cursor:
                cursor.execute('DELETE FROM chunks WHERE "fileId" = %s', (file_id,))
                execute_values(
                    cursor,
                    'INSERT INTO chunks (id, "fileId", "chunkIndex", content, "createdAt") VALUES %s',
                    [(file_id, index, chunk_content) for index, chunk_content in enumerate(chunks)],
                    template="(gen_random_uuid(), %s, %s, %s, NOW())",
                )
                cursor.execute("UPDATE files SET status = 'PROCESSED' WHERE id = %s", (file_id,))
                if node_id:
                    update_node_summary_in_cursor(cursor, node_id)
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

        print(f"Successfully processed: fileId={file_id}, chunks={len(chunks)}", flush=True)
        return len(chunks)

    except Exception as exc:
        print(f"Error processing: fileId={file_id}, error={exc}", flush=True)
        conn = psycopg2.connect(database_url)
        try:
            with conn.cursor() as cursor:
                cursor.execute("UPDATE files SET status = 'FAILED' WHERE id = %s", (file_id,))
            conn.commit()
        finally:
            conn.close()
        return 0


async def process_node_files(node_id: str) -> None:
    """Process all PENDING files under a single accessed node."""
    while True:
        file_record = await asyncio.to_thread(claim_pending_file_for_node, node_id)
        if not file_record:
            break
        await asyncio.to_thread(process_file_sync, file_record)


class NodeWorkerManager:
    """Manages an in-process async queue of accessed nodes for background file processing."""

    def __init__(self) -> None:
        self._queue: Optional[asyncio.Queue[str]] = None
        self._queued_nodes: set[str] = set()
        self._task: Optional[asyncio.Task] = None

    def _ensure_queue(self) -> asyncio.Queue[str]:
        if self._queue is None:
            self._queue = asyncio.Queue()
        return self._queue

    def enqueue(self, node_id: str) -> bool:
        if node_id in self._queued_nodes:
            return False
        queue = self._ensure_queue()
        self._queued_nodes.add(node_id)
        queue.put_nowait(node_id)
        return True

    async def _run(self) -> None:
        queue = self._ensure_queue()
        print("Background node file worker started...", flush=True)
        while True:
            node_id = await queue.get()
            self._queued_nodes.discard(node_id)
            try:
                await process_node_files(node_id)
            except Exception as exc:
                print(f"Worker error for node {node_id}: {exc}", flush=True)
            finally:
                queue.task_done()

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._ensure_queue()
            self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        if self._task is not None and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        self._task = None
        self._queue = None
        self._queued_nodes.clear()


worker_manager = NodeWorkerManager()


def enqueue_node(node_id: str) -> bool:
    return worker_manager.enqueue(node_id)


def start_worker() -> None:
    worker_manager.start()


async def stop_worker() -> None:
    await worker_manager.stop()
