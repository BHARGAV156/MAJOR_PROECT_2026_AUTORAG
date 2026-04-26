from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime

class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(default=5, ge=1, le=20)
    confidence_threshold: float = Field(default=0.75, ge=0.0, le=1.0)
    max_loops: int = Field(default=3, ge=1, le=5)
    model: Literal["openai", "claude", "groq", "gemini"] = "groq"
    sources: Optional[List[str]] = None

class RetrievedChunk(BaseModel):
    chunk_id: str
    content: str
    source: str
    score: float
    metadata: Optional[dict] = {}

class PipelineStep(BaseModel):
    step: str
    status: str
    message: str
    duration_ms: Optional[float] = None
    data: Optional[dict] = None

class QueryResponse(BaseModel):
    query_id: str
    query: str
    answer: str
    confidence: float
    loops_taken: int
    model_used: str
    chunks_retrieved: List[RetrievedChunk]
    pipeline_steps: List[PipelineStep]
    total_duration_ms: float
    threshold_passed: bool
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class DocumentIngestRequest(BaseModel):
    content: str = Field(..., min_length=10)
    source: str = Field(default="manual")
    title: Optional[str] = None
    metadata: Optional[dict] = {}
