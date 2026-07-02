from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Smart Crop Yield API"
    environment: str = "development"
    database_url: str = "sqlite:///./smart_crop.db"
    jwt_secret_key: str = Field(default="change-this-before-production")
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    openweather_api_key: str = ""
    openweather_base_url: str = "https://api.openweathermap.org/data/2.5"
    model_dir: str = "./models"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5174,http://127.0.0.1:5174,"
        "http://localhost:5175,http://127.0.0.1:5175,"
        "http://localhost:5176,http://127.0.0.1:5176,"
        "https://smart-crop-yield-platform.vercel.app,"
        "https://smartagri31.netlify.app"
    )
    # Regex covers ALL subdomains of vercel.app, pages.dev, netlify.app, and onrender.com
    # plus localhost / 127.0.0.1 on ports 5170-5179.
    # This means branch-preview URLs (e.g. deploy-preview-5--smartagri31.netlify.app)
    # are allowed automatically without changing the env var.
    cors_origin_regex: str | None = (
        r"https://(.*\.vercel\.app|.*\.pages\.dev|.*\.netlify\.app|.*\.onrender\.com)"
        r"|http://(localhost|127\.0\.0\.1):517[0-9]"
    )

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

