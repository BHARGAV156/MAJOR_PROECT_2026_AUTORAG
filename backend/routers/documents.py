from fastapi import APIRouter, HTTPException
from models.schemas import DocumentIngestRequest
from models.mongo import documents_col
from services.embedder import embed_texts, chunk_text
from utils.logger import get_logger
from datetime import datetime
from bson import ObjectId
import hashlib

router = APIRouter(prefix="/api/documents", tags=["documents"])
logger = get_logger(__name__)


@router.post("/ingest")
async def ingest(req: DocumentIngestRequest):
    chunks = chunk_text(req.content)
    if not chunks:
        raise HTTPException(400, "Document too short")
    embeddings = await embed_texts(chunks)
    doc_id = str(ObjectId())
    col = documents_col()
    docs = [{
        "document_id": doc_id,
        "chunk_index": i,
        "content": chunk,
        "embedding": emb,
        "source": req.source,
        "title": req.title or req.source,
        "metadata": req.metadata or {},
        "content_hash": hashlib.md5(chunk[:80].encode()).hexdigest(),
        "created_at": datetime.utcnow()
    } for i, (chunk, emb) in enumerate(zip(chunks, embeddings))]
    await col.insert_many(docs)
    logger.info(f"Ingested {len(docs)} chunks from '{req.source}'")
    return {"document_id": doc_id, "chunks_created": len(docs), "source": req.source, "message": f"Ingested {len(docs)} chunks"}


@router.get("/list")
async def list_docs():
    col = documents_col()
    pipeline = [
        {"$group": {"_id": "$document_id", "title": {"$first": "$title"}, "source": {"$first": "$source"}, "chunk_count": {"$sum": 1}, "created_at": {"$first": "$created_at"}}},
        {"$sort": {"created_at": -1}},
        {"$limit": 50}
    ]
    result = []
    async for doc in col.aggregate(pipeline):
        result.append({
            "id": doc["_id"],
            "title": doc.get("title"),
            "source": doc.get("source", "unknown"),
            "chunk_count": doc.get("chunk_count", 0),
            "created_at": str(doc.get("created_at", ""))
        })
    return result


@router.delete("/{document_id}")
async def delete_doc(document_id: str):
    col = documents_col()
    r = await col.delete_many({"document_id": document_id})
    if r.deleted_count == 0:
        raise HTTPException(404, "Document not found")
    return {"deleted": r.deleted_count}


@router.get("/stats")
async def stats():
    col = documents_col()
    total = await col.count_documents({})
    sources = {}
    async for doc in col.aggregate([{"$group": {"_id": "$source", "count": {"$sum": 1}}}]):
        sources[doc["_id"]] = doc["count"]
    return {"total_chunks": total, "sources": sources, "unique_sources": len(sources)}
