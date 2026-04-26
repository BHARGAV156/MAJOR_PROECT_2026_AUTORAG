from dotenv import load_dotenv
import os

load_dotenv(override=True)

class Settings:
    mongodb_uri:       str   = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    mongodb_db:        str   = os.getenv("MONGODB_DB", "adaptive_rag")
    openai_api_key:    str   = os.getenv("OPENAI_API_KEY", "")
    anthropic_api_key: str   = os.getenv("ANTHROPIC_API_KEY", "")
    groq_api_key:      str   = os.getenv("GROQ_API_KEY", "")
    gemini_api_key:    str   = os.getenv("GEMINI_API_KEY", "")
    default_model:     str   = os.getenv("DEFAULT_MODEL", "groq")
    confidence_threshold: float = float(os.getenv("CONFIDENCE_THRESHOLD", "0.75"))
    max_loops:         int   = int(os.getenv("MAX_LOOPS", "3"))
    top_k:             int   = int(os.getenv("TOP_K", "5"))
    cors_origins:      str   = os.getenv("CORS_ORIGINS", "*")

settings = Settings()
