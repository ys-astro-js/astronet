from fastapi import APIRouter

from astronet_backend import __version__
from astronet_backend.core.config import SettingsDep
from astronet_backend.schemas.health import HealthResponse, StatusResponse

router = APIRouter(tags=["health"])


@router.get("/healthz")
async def healthz() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/api/v1/status")
async def status(settings: SettingsDep) -> StatusResponse:
    return StatusResponse(
        service=settings.app_name,
        version=__version__,
        environment=settings.env,
    )
