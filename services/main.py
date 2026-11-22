from fastapi import FastAPI
from routes.node_router import router as node_router
app = FastAPI(title = "oneTree services", description= "FastAPI server that handles blob data and other services for oneTree")

app.include_router(node_router, prefix="/nodes")

@app.get("/")
async def root():
    return {"message": "reached main.py"}
