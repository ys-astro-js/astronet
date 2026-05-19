import uvicorn

from astronet_backend.core.config import get_settings


def main() -> None:
    settings = get_settings()

    uvicorn.run(
        "astronet_backend.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
