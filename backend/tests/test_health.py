from fastapi.testclient import TestClient

from astronet_backend.main import app

client = TestClient(app)


def test_healthz() -> None:
    response = client.get("/healthz")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_status() -> None:
    response = client.get("/api/v1/status")

    assert response.status_code == 200
    assert response.json() == {
        "service": "Astronet Backend",
        "version": "0.1.0",
        "environment": "development",
    }
