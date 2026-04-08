"""
Clerk JWT verification for FastAPI.
Verifies tokens using Clerk's JWKS endpoint.
"""

import httpx
from jose import jwt, JWTError
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
import time

from app.core.config import settings
from app.core.logging import get_logger
from app.db.mongodb import get_database

logger = get_logger(__name__)
security = HTTPBearer()

# JWKS cache
_jwks_cache: Optional[dict] = None
_jwks_cache_time: float = 0
_JWKS_CACHE_TTL = 3600  # 1 hour


async def get_jwks() -> dict:
    """Fetch and cache Clerk JWKS."""
    global _jwks_cache, _jwks_cache_time

    now = time.time()
    if _jwks_cache and (now - _jwks_cache_time) < _JWKS_CACHE_TTL:
        return _jwks_cache

    async with httpx.AsyncClient() as client:
        response = await client.get(settings.CLERK_JWKS_URL, timeout=10)
        response.raise_for_status()
        _jwks_cache = response.json()
        _jwks_cache_time = now
        logger.info("JWKS refreshed from Clerk")
        return _jwks_cache


async def verify_clerk_token(token: str) -> dict:
    """Verify a Clerk JWT and return the payload."""
    try:
        jwks = await get_jwks()
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")

        key = None
        for jwk in jwks.get("keys", []):
            if jwk.get("kid") == kid:
                key = jwk
                break

        if not key:
            logger.warning(f"No JWKS key found for kid={kid}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unable to find matching signing key",
            )

        payload = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )

        return payload

    except JWTError as e:
        logger.warning(f"JWT verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired token: {e}",
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db=Depends(get_database),
) -> dict:
    """
    Dependency: Extract and verify current user from JWT.
    Creates user in MongoDB if first time.

    KEY DESIGN: Uses clerk_user_id (the Clerk `sub` claim — always a stable
    string like `user_xxx`) as the cross-collection join key everywhere.
    Never use MongoDB _id for cross-collection references — it causes
    ObjectId vs string type-mismatch query failures.
    """
    token = credentials.credentials
    payload = await verify_clerk_token(token)

    clerk_user_id = payload.get("sub")
    if not clerk_user_id:
        logger.warning("JWT has no 'sub' claim")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload: missing sub",
        )

    users_collection = db["users"]
    user = await users_collection.find_one({"clerk_user_id": clerk_user_id})

    if not user:
        email = payload.get("email", "")
        if not email:
            email_addresses = payload.get("email_addresses", [])
            if email_addresses:
                email = email_addresses[0].get("email_address", "")

        from datetime import datetime, timezone
        new_user = {
            "clerk_user_id": clerk_user_id,
            "email": email,
            "created_at": datetime.now(timezone.utc),
            "role": "user",
        }
        result = await users_collection.insert_one(new_user)
        new_user["_id"] = str(result.inserted_id)
        new_user["user_id"] = clerk_user_id
        logger.info(f"New user created: {clerk_user_id}")
        return new_user

    user["_id"] = str(user["_id"])
    user["user_id"] = clerk_user_id
    return user


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(
        HTTPBearer(auto_error=False)
    ),
    db=Depends(get_database),
) -> Optional[dict]:
    """Optional auth - returns None if no token provided."""
    if not credentials:
        return None
    return await get_current_user(credentials, db)