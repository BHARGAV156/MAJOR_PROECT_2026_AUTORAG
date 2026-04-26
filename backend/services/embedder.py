import hashlib, math
from typing import List
from utils.logger import get_logger

logger = get_logger(__name__)

def _hash_embed(text: str, dim: int = 1536) -> List[float]:
    result = []
    for i in range(dim):
        h = hashlib.sha256(f"{text[:300]}_{i}".encode()).hexdigest()
        val = int(h[:8], 16) / 0xffffffff
        result.append(val * 2 - 1)
    norm = math.sqrt(sum(x * x for x in result))
    return [x / norm for x in result] if norm > 0 else result

async def embed_text(text: str) -> List[float]:
    return _hash_embed(text)

async def embed_texts(texts: List[str]) -> List[List[float]]:
    return [_hash_embed(t) for t in texts]

def chunk_text(text: str, max_words: int = 300, overlap: int = 30) -> List[str]:
    words = text.split()
    chunks, start = [], 0
    while start < len(words):
        end = min(start + max_words, len(words))
        chunk = " ".join(words[start:end]).strip()
        if len(chunk) > 30:
            chunks.append(chunk)
        if end == len(words):
            break
        start += max_words - overlap
    return chunks
