from functools import lru_cache
from ipaddress import ip_address
from typing import Annotated, Literal

from fastapi import Depends
from pydantic import Field, field_validator, model_validator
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
    bind_scope: Literal["loopback", "container"] = "loopback"

    @field_validator("host")
    @classmethod
    def host_must_not_be_empty(cls, value: str) -> str:
        host = value.strip()
        if not host:
            raise ValueError("BACKEND_HOST must not be empty.")

        return host

    @model_validator(mode="after")
    def host_must_match_bind_scope(self) -> "Settings":
        if self.host.lower() == "localhost":
            return self

        try:
            parsed_address = ip_address(self.host)
        except ValueError as exc:
            raise ValueError(
                "BACKEND_HOST must be a loopback IP address or localhost."
            ) from exc

        if parsed_address.is_loopback:
            return self

        if self.bind_scope == "container" and self.host == "0.0.0.0":
            return self

        if self.bind_scope == "container" and self.host == "::":
            return self

        if self.bind_scope == "container":
            raise ValueError(
                "BACKEND_HOST must be 0.0.0.0 or :: for container binding."
            )

        if self.bind_scope == "loopback":
            raise ValueError("BACKEND_HOST must bind only to a loopback address.")

        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


SettingsDep = Annotated[Settings, Depends(get_settings)]
