"""
main.py — FastAPI application entry point.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import ALLOWED_ORIGINS, validate_config
from .database import init_db
from .routers import auth, ai, health, files, prompts, usage, settings, requirements
from .utils.errors import register_exception_handlers
from .utils.logger import get_logger

logger = get_logger(__name__)

# ---------------------------------------------------------------------------
# Startup validation
# ---------------------------------------------------------------------------
validate_config()

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Thedal AI Backend",
    version="1.0.0",
    description="Production-ready FastAPI backend for Thedal AI Workspace.",
)

# ---------------------------------------------------------------------------
# Middleware
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Exception handlers
# ---------------------------------------------------------------------------
register_exception_handlers(app)

# ---------------------------------------------------------------------------
# Database init
# ---------------------------------------------------------------------------
init_db()

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(ai.workspace_router)
app.include_router(files.router)
app.include_router(prompts.router)
app.include_router(usage.router)
app.include_router(settings.router)
app.include_router(requirements.router)

logger.info("Thedal AI backend started", extra={"allowed_origins": ALLOWED_ORIGINS})
