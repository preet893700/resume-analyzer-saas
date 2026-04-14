"""
AI Resume Analyzer - FastAPI Application Entry Point
Production-grade, async, modular architecture.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import time

from app.core.config import settings
from app.core.logging import get_logger, setup_logging
from app.db.mongodb import connect_db, disconnect_db
from app.routers import auth, resume, analysis
from app.modules.interview_prep import router as interview_prep

setup_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle application startup and shutdown."""
    logger.info("Starting AI Resume Analyzer API...")
    await connect_db()
    logger.info("Database connected.")
    yield
    logger.info("Shutting down...")
    await disconnect_db()
    logger.info("Database disconnected.")


app = FastAPI(
    title="AI Resume Analyzer API",
    description="Production-grade AI-powered resume analysis SaaS",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    # CRITICAL: Disable trailing-slash redirects.
    # A 307 redirect on cross-origin requests strips the Authorization header,
    # causing all protected endpoints to return 403 silently.
    redirect_slashes=False,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request timing + debug logging middleware
@app.middleware("http")
async def request_middleware(request: Request, call_next):
    start = time.perf_counter()
    # Log auth header presence for debugging (never log the token value)
    has_auth = "Authorization" in request.headers
    response = await call_next(request)
    duration = time.perf_counter() - start
    response.headers["X-Process-Time"] = str(round(duration * 1000, 2))
    if response.status_code in (401, 403):
        logger.warning(
            f"Auth failure: {request.method} {request.url.path} "
            f"→ {response.status_code} | has_auth_header={has_auth}"
        )
    return response


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": "An unexpected error occurred. Please try again.",
            "detail": str(exc) if settings.DEBUG else None,
        },
    )


# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(resume.router, prefix="/api/resumes", tags=["Resumes"])
app.include_router(analysis.router, prefix="/api/analyses", tags=["Analyses"])
app.include_router(interview_prep.router, prefix="/api/interview-prep", tags=["Interview Prep"])


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "version": "1.0.0"}