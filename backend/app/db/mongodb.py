"""
MongoDB async connection management using Motor.
"""

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from typing import Optional
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_client: Optional[AsyncIOMotorClient] = None
_database: Optional[AsyncIOMotorDatabase] = None


async def connect_db():
    """Initialize MongoDB connection and create indexes."""
    global _client, _database

    _client = AsyncIOMotorClient(settings.MONGODB_URL)
    _database = _client[settings.MONGODB_DB_NAME]

    # Create indexes
    await _create_indexes()
    logger.info(f"Connected to MongoDB: {settings.MONGODB_DB_NAME}")


async def _create_indexes():
    """Create database indexes for performance."""
    db = _database

    # Users
    await db["users"].create_index("clerk_user_id", unique=True)
    await db["users"].create_index("email")

    # Resumes
    await db["resumes"].create_index("user_id")
    await db["resumes"].create_index("created_at")

    # Analyses
    await db["analyses"].create_index("user_id")
    await db["analyses"].create_index("resume_id")
    await db["analyses"].create_index("created_at")
    await db["analyses"].create_index([("user_id", 1), ("created_at", -1)])

    logger.info("Database indexes created/verified")


async def disconnect_db():
    """Close MongoDB connection."""
    global _client
    if _client:
        _client.close()
        logger.info("MongoDB connection closed")


def get_database() -> AsyncIOMotorDatabase:
    """Dependency: Get database instance."""
    if _database is None:
        raise RuntimeError("Database not initialized")
    return _database