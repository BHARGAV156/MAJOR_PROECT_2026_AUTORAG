import time
from typing import List, Optional
from models.schemas import RetrievedChunk
from models.mongo import documents_col
from utils.logger import get_logger

logger = get_logger(__name__)

STOPWORDS = {
    'what','are','the','how','can','does','do','is','in','of','for',
    'and','to','a','an','i','my','me','you','your','it','be','was',
    'were','will','have','has','had','this','that','with','from','or',
    'but','not','at','by','on','about','should','could','would','when',
    'where','who','which','why','their','they','them','there','these'
}

async def retrieve_chunks(query: str, top_k: int = 5, sources: Optional[List[str]] = None):
    t0 = time.time()
    col = documents_col()
    chunks = []

    try:
        # Extract meaningful keywords
        keywords = [
            w for w in query.lower().split()
            if w not in STOPWORDS and len(w) > 2
        ][:8]

        logger.info(f"Keywords: {keywords}")

        # Only search in health-knowledge — exclude dynamic-update and system
        filter_query = {
            "source": "health-knowledge"
        }

        # Add keyword search
        if keywords:
            regex = "|".join(keywords)
            filter_query["content"] = {"$regex": regex, "$options": "i"}

        # Fetch candidates
        cursor = col.find(
            filter_query,
            {"_id": 1, "content": 1, "source": 1, "metadata": 1}
        ).limit(top_k * 4)

        docs = []
        async for doc in cursor:
            content = doc.get("content", "").lower()
            score = sum(1 for kw in keywords if kw in content) / max(len(keywords), 1)
            docs.append((score, doc))

        # Sort and take top_k
        docs.sort(key=lambda x: x[0], reverse=True)
        docs = docs[:top_k]

        for score, doc in docs:
            chunks.append(RetrievedChunk(
                chunk_id=str(doc["_id"]),
                content=doc.get("content", ""),
                source=doc.get("source", "unknown"),
                score=round(min(score + 0.2, 0.99), 4),
                metadata=doc.get("metadata", {})
            ))

        logger.info(f"Retrieved {len(chunks)} chunks from health-knowledge")

    except Exception as e:
        logger.error(f"Search error: {e}")

    # Fallback if nothing found
    if not chunks:
        # Try without keyword filter
        try:
            cursor = col.find(
                {"source": "health-knowledge"},
                {"_id": 1, "content": 1, "source": 1, "metadata": 1}
            ).limit(top_k)
            async for doc in cursor:
                chunks.append(RetrievedChunk(
                    chunk_id=str(doc["_id"]),
                    content=doc.get("content", ""),
                    source=doc.get("source", "unknown"),
                    score=0.5,
                    metadata=doc.get("metadata", {})
                ))
        except Exception as e:
            logger.error(f"Fallback search failed: {e}")

    if not chunks:
        chunks.append(RetrievedChunk(
            chunk_id="none",
            content="No health documents found. Please run health_docs.py to add documents.",
            source="system",
            score=0.1,
            metadata={}
        ))

    ms = round((time.time() - t0) * 1000, 2)
    logger.info(f"Final: {len(chunks)} chunks in {ms}ms")
    return chunks, ms
