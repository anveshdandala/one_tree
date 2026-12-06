from fastapi import APIRouter

from workers.file_processer import enqueue_node

router = APIRouter()


@router.post("/{node_id}/process", status_code=202)
async def trigger_node_processing(node_id: str):
    queued = enqueue_node(node_id)
    return {
        "status": "queued" if queued else "already_queued",
        "nodeId": node_id,
    }
