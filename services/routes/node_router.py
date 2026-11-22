from fastapi import FastAPI, HTTPException, APIRouter
from pydantic import BaseModel
import fitz  # PyMuPDF
import requests
import io
import psycopg2
import os



router = APIRouter()

class ProcessRequest(BaseModel):
    fileId: str
    cloudUrl: str

def simple_token_splitter(text: str, max_chars: int = 2000):
    """
    Simple chunker approximating a 512-token limit 
    (roughly ~2000 characters per chunk).
    """
    return [text[i:i + max_chars] for i in range(0, len(text), max_chars)]

@router.get("/process")
async def process_pdf(data: ProcessRequest):
    print(f"Process request received: fileId={data.fileId}, cloudUrl={data.cloudUrl}", flush=True)
    try:
        # 1. Download the PDF bytes from your R2 public URL
        response = requests.get(data.cloudUrl, timeout=30)
        print(f"Cloud download response: fileId={data.fileId}, status={response.status_code}, bytes={len(response.content)}", flush=True)
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to download file from cloud URL")
        
        pdf_bytes = io.BytesIO(response.content)

        # 2. Parse PDF text using PyMuPDF (fitz)
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        full_text = ""
        for page in doc:
            full_text += page.get_text()

        if not full_text.strip():
            raise HTTPException(status_code=400, detail="PDF contains no extractable text")

        # 3. Chunk the text
        chunks = simple_token_splitter(full_text)
        print(f"PDF processed: fileId={data.fileId}, pages={len(doc)}, chunks={len(chunks)}", flush=True)

        # 4. Return the chunks back to Node.js in the response
        return {
            "status": "success",
            "fileId": data.fileId,
            "chunks": chunks
        }

    except Exception as e:
        print(f"Error processing file {data.fileId}: {str(e)}", flush=True)
        raise HTTPException(status_code=500, detail=str(e))