import uvicorn

from astronet.config import get_settings


def main() -> None:
    settings = get_settings()

    uvicorn.run(
        "astronet.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
