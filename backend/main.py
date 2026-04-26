from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from models.mongo import connect_db, close_db
from routers import query, documents, dashboard
from utils.logger import get_logger

logger = get_logger("main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Adaptive Agentic RAG Framework starting...")
    await connect_db()
    logger.info("✅ All services ready")
    yield
    await close_db()


app = FastAPI(title="Adaptive RAG", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(query.router)
app.include_router(documents.router)
app.include_router(dashboard.router)


@app.get("/api/health")
async def health():
    from config import settings
    return {
        "status": "ok",
        "models_available": {
            "groq":   bool(settings.groq_api_key),
            "openai": bool(settings.openai_api_key and settings.openai_api_key.startswith("sk-")),
            "claude": bool(settings.anthropic_api_key),
            "gemini": bool(settings.gemini_api_key),
        },
        "default_model": settings.default_model,
    }
