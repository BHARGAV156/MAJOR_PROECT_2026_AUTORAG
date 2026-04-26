from utils.logger import get_logger
logger = get_logger(__name__)

async def run_update_agent(query: str, iteration: int) -> dict:
    from models.mongo import documents_col
    from services.embedder import embed_texts
    from datetime import datetime

    snippets = [
        f"Health update {iteration}: Research on {query[:50]} indicates that early detection and proper medical consultation are essential for better outcomes.",
        f"Medical knowledge update {iteration}: Healthcare professionals recommend regular checkups and preventive care for maintaining good health.",
        f"Clinical update {iteration}: Evidence-based medicine shows that lifestyle modifications including diet and exercise significantly improve health outcomes.",
    ]

    try:
        embeddings = await embed_texts(snippets)
        col = documents_col()
        docs = [{
            "content": s,
            "source": f"dynamic-update-{iteration}",
            "embedding": e,
            "metadata": {"iteration": iteration},
            "created_at": datetime.utcnow()
        } for s, e in zip(snippets, embeddings)]
        await col.insert_many(docs)
        logger.info(f"Update agent added {len(docs)} chunks")
        return {"chunks_added": len(docs), "sources_updated": [f"dynamic-update-{iteration}"]}
    except Exception as e:
        logger.warning(f"Update agent failed: {e}")
        return {"chunks_added": 0, "sources_updated": []}
