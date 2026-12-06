from contextlib import asynccontextmanager

from fastapi import FastAPI

from routes.node_router import router as node_router
from workers.file_processer import start_worker, stop_worker


@asynccontextmanager
async def lifespan(_app: FastAPI):
    start_worker()
    try:
        yield
    finally:
        await stop_worker()


app = FastAPI(
    title="oneTree services",
    description="FastAPI server that handles background file processing for oneTree",
    lifespan=lifespan,
)

app.include_router(node_router, prefix="/nodes")


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.get("/")
async def root():
    return {"message": "reached main.py"}
