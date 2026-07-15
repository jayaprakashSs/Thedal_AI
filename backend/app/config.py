import os
from dotenv import load_dotenv

# ---------------------------------------------------------------------------
# Load .env files from project root (dev only — production uses real env vars)
# ---------------------------------------------------------------------------
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
load_dotenv(os.path.join(ROOT_DIR, ".env.local"))
load_dotenv(os.path.join(ROOT_DIR, ".env"))

# ---------------------------------------------------------------------------
# Environment variables
# ---------------------------------------------------------------------------
ENV = os.getenv("APP_ENV", "development")  # "development" | "production"

JWT_SECRET: str = os.getenv(
    "JWT_SECRET", "super-secret-dev-key-for-nextjs-dashboard-scaffold"
)
OPENROUTER_API_KEY: str | None = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL: str = os.getenv(
    "OPENROUTER_MODEL", "meta-llama/llama-3.1-8b-instruct"
)
OPENROUTER_TIMEOUT: int = int(os.getenv("OPENROUTER_TIMEOUT", "60"))

DB_PATH: str = os.getenv(
    "DB_PATH", os.path.join(ROOT_DIR, "prisma", "dev.db")
)

# CORS — comma-separated list of allowed origins
ALLOWED_ORIGINS: list[str] = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if o.strip()
]

# Rate limiting — requests per minute for /api/ai/chat
CHAT_RATE_LIMIT: str = os.getenv("CHAT_RATE_LIMIT", "30/minute")


def validate_config() -> None:
    """
    Call this at application startup. In production, raises RuntimeError if any
    critical environment variable is missing or left at its insecure default.
    """
    if ENV != "production":
        return  # skip strict checks in development

    errors: list[str] = []

    if not OPENROUTER_API_KEY:
        errors.append("OPENROUTER_API_KEY is not set.")

    if JWT_SECRET == "super-secret-dev-key-for-nextjs-dashboard-scaffold":
        errors.append(
            "JWT_SECRET is still the insecure development default. "
            "Set a strong random secret in production."
        )

    if errors:
        raise RuntimeError(
            "Application startup failed due to missing/insecure configuration:\n"
            + "\n".join(f"  • {e}" for e in errors)
        )

