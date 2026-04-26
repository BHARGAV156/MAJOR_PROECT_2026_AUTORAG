from motor.motor_asyncio import AsyncIOMotorClient
from utils.logger import get_logger

logger = get_logger(__name__)
_client = None

async def connect_db():
    global _client
    from config import settings
    _client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=20000)
    await _client.admin.command("ping")
    logger.info("✅ MongoDB connected successfully")
    db = _client[settings.mongodb_db]
    existing = await db.list_collection_names()
    for col in ["documents", "query_logs"]:
        if col not in existing:
            await db.create_collection(col)

async def close_db():
    global _client
    if _client:
        _client.close()

def get_db():
    from config import settings
    return _client[settings.mongodb_db]

def documents_col():  return get_db()["documents"]
def query_logs_col(): return get_db()["query_logs"]
