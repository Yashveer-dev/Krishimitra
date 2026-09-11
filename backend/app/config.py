"""
KrishimitraAI — Application Settings
--------------------------------------
Uses pydantic-settings (Pydantic v2 compatible).
All required fields have sensible defaults so the app boots without
a fully-configured .env in development.
"""
import os
from typing import List, Optional
from pydantic_settings import BaseSettings   # pydantic v2 — pydantic-settings package


class Settings(BaseSettings):
    # Application
    app_name: str = "KrishimitraAI"
    app_version: str = "2.0.0"
    debug: bool = False
    environment: str = "development"

    # Database (optional — not required for the FastAPI ML API)
    database_url: Optional[str] = None
    db_pool_size: int = 10
    db_max_overflow: int = 20

    # Redis (optional)
    redis_url: str = "redis://localhost:6379"

    # Security (defaults prevent crash in dev; override in prod)
    secret_key: str = "change-me-in-production-use-32-chars"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # CORS
    allowed_origins: List[str] = ["*"]
    allowed_methods: List[str] = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allowed_headers: List[str] = ["*"]

    # External API Keys
    openweather_api_key: Optional[str] = None
    agmarknet_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None

    # File / Upload
    upload_dir: str = "uploads"
    max_file_size: int = 10 * 1024 * 1024  # 10 MB

    # Logging
    log_level: str = "INFO"
    log_file: str = "logs/app.log"

    # ML Model Paths
    model_dir: str = "data/models"
    dataset_dir: str = "data/raw"

    # Rate Limiting
    rate_limit_per_minute: int = 60
    rate_limit_per_hour: int = 1000

    # Monitoring
    sentry_dsn: Optional[str] = None

    model_config = {"env_file": ".env", "case_sensitive": False}


# Singleton — import this everywhere
settings = Settings()
