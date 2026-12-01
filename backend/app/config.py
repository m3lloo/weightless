"""Environment-driven configuration."""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


class Config:
    ENV = os.environ.get("FLASK_ENV", "development")
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-key")
    SUPABASE_URL = os.environ.get("SUPABASE_URL", "").strip()
    SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "").strip()
    CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
    FRONTEND_DIST = ROOT / "public"  # `npm run build` writes here; Vercel serves it from the CDN
    RATELIMIT_STORAGE_URI = "memory://"
    RATELIMIT_DEFAULT = "120 per minute"
    MAX_CONTENT_LENGTH = 64 * 1024


class TestConfig(Config):
    ENV = "testing"
    TESTING = True
    SUPABASE_URL = ""
    SUPABASE_SERVICE_KEY = ""
    RATELIMIT_ENABLED = False
