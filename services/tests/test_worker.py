import os
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

import pymupdf
from fastapi.testclient import TestClient

SERVICES_DIR = Path(__file__).resolve().parents[1]
if str(SERVICES_DIR) not in sys.path:
    sys.path.insert(0, str(SERVICES_DIR))

from main import app
from workers import file_processer


def build_pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    if text:
        page.insert_text((72, 72), text)
    data = doc.tobytes()
    doc.close()
    return data


class WorkerTests(unittest.TestCase):
    def setUp(self):
        os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test")

    def test_trigger_endpoint_queues_node_and_runs_worker(self):
        processed_nodes = []

        async def fake_process_node_files(node_id: str):
            processed_nodes.append(node_id)

        with patch.object(file_processer, "process_node_files", side_effect=fake_process_node_files):
            with TestClient(app) as client:
                resp = client.post("/nodes/node-abc/process")
                self.assertEqual(resp.status_code, 202)
                self.assertEqual(resp.json()["nodeId"], "node-abc")
                self.assertIn(resp.json()["status"], {"queued", "already_queued"})

        self.assertEqual(processed_nodes, ["node-abc"])

    def test_process_file_sync_persists_chunks_and_marks_processed(self):
        pdf_bytes = build_pdf_bytes("OneTree background worker test content.")
        mock_response = MagicMock(status_code=200, content=pdf_bytes)

        mock_cursor = MagicMock()
        mock_cursor.fetchone.return_value = ("My node notes",)
        mock_cursor.fetchall.return_value = [
            ("file-1", "OneTree background worker test content."),
        ]
        mock_conn = MagicMock()
        mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

        with (
            patch("workers.file_processer.requests.get", return_value=mock_response),
            patch("workers.file_processer.psycopg2.connect", return_value=mock_conn),
            patch("workers.file_processer.execute_values") as mock_execute_values,
        ):
            chunk_count = file_processer.process_file_sync(
                {
                    "id": "file-1",
                    "nodeId": "node-1",
                    "cloudUrl": "https://cdn.example.com/file.pdf",
                }
            )

        self.assertEqual(chunk_count, 1)
        mock_execute_values.assert_called_once()
        inserted_rows = mock_execute_values.call_args.args[2]
        self.assertEqual(len(inserted_rows), 1)
        self.assertEqual(inserted_rows[0][0], "file-1")
        self.assertIn("OneTree background worker test content.", inserted_rows[0][2])

        executed_sql = [call.args[0] for call in mock_cursor.execute.call_args_list]
        self.assertTrue(any("UPDATE files SET status = 'PROCESSED'" in sql for sql in executed_sql))
        summary_calls = [
            call for call in mock_cursor.execute.call_args_list
            if "UPDATE nodes SET summary" in call.args[0]
        ]
        self.assertEqual(len(summary_calls), 1)
        self.assertEqual(
            summary_calls[0].args[1][0],
            "My node notes\n\nOneTree background worker test content.",
        )
        mock_conn.commit.assert_called_once()

    def test_process_file_sync_marks_failed_on_download_error(self):
        mock_response = MagicMock(status_code=404, content=b"")
        mock_cursor = MagicMock()
        mock_conn = MagicMock()
        mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

        with (
            patch("workers.file_processer.requests.get", return_value=mock_response),
            patch("workers.file_processer.psycopg2.connect", return_value=mock_conn),
        ):
            chunk_count = file_processer.process_file_sync(
                {
                    "id": "file-2",
                    "nodeId": "node-1",
                    "cloudUrl": "https://cdn.example.com/missing.pdf",
                }
            )

        self.assertEqual(chunk_count, 0)
        executed_sql = [call.args[0] for call in mock_cursor.execute.call_args_list]
        self.assertTrue(any("UPDATE files SET status = 'FAILED'" in sql for sql in executed_sql))
        mock_conn.commit.assert_called_once()


    def test_process_node_files_drains_all_pending_files_for_node(self):
        claimed = [
            {"id": "file-a", "nodeId": "node-xyz", "cloudUrl": "https://cdn.example.com/a.pdf"},
            {"id": "file-b", "nodeId": "node-xyz", "cloudUrl": "https://cdn.example.com/b.pdf"},
            None,
        ]
        processed_ids = []

        def fake_claim(node_id: str):
            self.assertEqual(node_id, "node-xyz")
            return claimed.pop(0)

        def fake_process(file_record: dict):
            processed_ids.append(file_record["id"])
            return 1

        async def run():
            await file_processer.process_node_files("node-xyz")

        with (
            patch("workers.file_processer.claim_pending_file_for_node", side_effect=fake_claim),
            patch("workers.file_processer.process_file_sync", side_effect=fake_process),
        ):
            import asyncio
            asyncio.run(run())

        self.assertEqual(processed_ids, ["file-a", "file-b"])


if __name__ == "__main__":
    unittest.main()
