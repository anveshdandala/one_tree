import asyncio
import os
import io
import pymupdf
import requests
import psycopg2
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.getenv("DATABASE_URL")

def simple_token_splitter(text: str, max_chars: int = 2000):
    return [text[i:i + max_chars] for i in range(0, len(text), max_chars)]

async def process_single_file(file_record):
    file_id = file_record["id"]
    cloud_url = file_record["cloudUrl"]
    
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()

    try:
        print(f"Starting processing: fileId={file_id}, cloudUrl={cloud_url}", flush=True)
        
        # 1. Mark as PROCESSING (Atomic lock concept)
        cursor.execute("UPDATE files SET status = 'PROCESSING' WHERE id = %s", (file_id,))
        conn.commit()

        # 2. Download from R2
        response = requests.get(cloud_url, timeout=30)
        if response.status_code != 200:
            raise Exception(f"Failed to download from cloud URL: HTTP {response.status_code}")

        pdf_bytes = io.BytesIO(response.content)

        # 3. Parse PDF with PyMuPDF
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        full_text = "".join([page.get_text() for page in doc])

        if not full_text.strip():
            raise Exception("PDF contains no extractable text")

        # 4. Chunk text
        chunks = simple_token_splitter(full_text)

        # 5. Insert Chunks
        for index, chunk_content in enumerate(chunks):
            cursor.execute(
                """
                INSERT INTO chunks (id, "fileId", "chunkIndex", content, "createdAt") 
                VALUES (gen_random_uuid(), %s, %s, %s, NOW())
                """,
                (file_id, index, chunk_content)
            )

        # 6. Mark as PROCESSED
        cursor.execute("UPDATE files SET status = 'PROCESSED' WHERE id = %s", (file_id,))
        conn.commit()
        print(f"Successfully processed: fileId={file_id}, chunks={len(chunks)}", flush=True)

    except Exception as e:
        print(f"Error processing: fileId={file_id}, error={str(e)}", flush=True)
        # Mark as FAILED so it doesn't get stuck in processing loop
        conn.rollback()
        cursor.execute("UPDATE files SET status = 'FAILED' WHERE id = %s", (file_id,))
        conn.commit()
    
    finally:
        cursor.close()
        conn.close()

async def poll_database_queue():
    """Background worker loop that checks for PENDING files every 5 seconds."""
    print("🚀 Python background queue worker started...")
    while True:
        try:
            conn = psycopg2.connect(DATABASE_URL)
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            # Fetch the oldest PENDING file
            cursor.execute(
                "SELECT id, \"cloudUrl\" FROM files WHERE status = 'PENDING' ORDER BY \"createdAt\" ASC LIMIT 1"
            )
            file_record = cursor.fetchone()
            
            cursor.close()
            conn.close()

            if file_record:
                print(f"Pending file found: fileId={file_record['id']}", flush=True)
                # Process the file asynchronously
                await process_single_file(file_record)
            else:
                # No pending files, sleep for 5 seconds to save CPU
                await asyncio.sleep(5)

        except Exception as e:
            print(f"Worker polling error: {str(e)}", flush=True)
            await asyncio.sleep(5)