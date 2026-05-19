from functools import lru_cache
from ipaddress import ip_address
from typing import Annotated

from fastapi import Depends
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="BACKEND_",
        extra="ignore",
    )

    app_name: str = "Astronet Backend"
    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)
    env: str = "development"
    reload: bool = False

    @field_validator("host")
    @classmethod
    def host_must_be_loopback(cls, value: str) -> str:
        host = value.strip()
        if not host:
            raise ValueError("BACKEND_HOST must not be empty.")

        if host.lower() == "localhost":
            return host

        try:
            parsed_address = ip_address(host)
        except ValueError as exc:
            raise ValueError(
                "BACKEND_HOST must be a loopback IP address or localhost."
            ) from exc

        if not parsed_address.is_loopback:
            raise ValueError("BACKEND_HOST must bind only to a loopback address.")

        return host


@lru_cache
def get_settings() -> Settings:
    return Settings()


SettingsDep = Annotated[Settings, Depends(get_settings)]
