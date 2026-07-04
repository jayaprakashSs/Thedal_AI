import os
from dotenv import load_dotenv

# Load env files from project root
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
load_dotenv(os.path.join(ROOT_DIR, ".env"))
load_dotenv(os.path.join(ROOT_DIR, ".env.local"))

JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-dev-key-for-nextjs-dashboard-scaffold")
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.1-8b-instruct")

DB_PATH = os.path.join(ROOT_DIR, "prisma", "dev.db")
