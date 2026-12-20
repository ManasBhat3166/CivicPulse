import json
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import field_validator
from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
    NoDecode
)


class Settings(BaseSettings):
    APP_NAME: str = "CivicPulse API"
    APP_VERSION: str = "1.0.0"

    DATABASE_URL: str

    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    DEMO_USER_PASSWORD: str

    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:5173"
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value):
        if isinstance(value, str):
            value = value.strip()

            if value.startswith("["):
                value = json.loads(value)
            else:
                value = value.split(",")

        origins = []

        for item in value:
            origin = item.strip().rstrip("/")
            parsed = urlsplit(origin)

            if (
                parsed.scheme not in ("http", "https")
                or not parsed.hostname
                or parsed.path
                or parsed.query
                or parsed.fragment
                or parsed.username
                or parsed.password
            ):
                raise ValueError(
                    f"Invalid CORS origin: {origin}"
                )

            origins.append(origin)

        return origins

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()