import pytest
from pydantic import ValidationError

from astronet.config import Settings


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


def test_settings_rejects_network_escape_hatch_from_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("BACKEND_HOST", "0.0.0.0")
    monkeypatch.setenv("BACKEND_ALLOW_NETWORK", "true")

    with pytest.raises(ValidationError):
        Settings()


def test_settings_allows_container_bind_scope() -> None:
    settings = Settings(host="0.0.0.0", bind_scope="container")

    assert settings.host == "0.0.0.0"
    assert settings.bind_scope == "container"


def test_settings_rejects_specific_network_host_in_container_scope() -> None:
    with pytest.raises(ValidationError):
        Settings(host="192.168.0.10", bind_scope="container")
