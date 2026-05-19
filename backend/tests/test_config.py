import pytest
from pydantic import ValidationError

from astronet_backend.core.config import Settings


@pytest.mark.parametrize("host", ["127.0.0.1", "localhost", "::1"])
def test_settings_allows_loopback_hosts(host: str) -> None:
    settings = Settings(host=host)

    assert settings.host == host


@pytest.mark.parametrize("host", ["0.0.0.0", "192.168.0.10", "example.com", ""])
def test_settings_rejects_non_loopback_hosts(host: str) -> None:
    with pytest.raises(ValidationError):
        Settings(host=host)


def test_settings_rejects_non_loopback_host_from_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("BACKEND_HOST", "0.0.0.0")

    with pytest.raises(ValidationError):
        Settings()
