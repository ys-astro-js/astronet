# Backend Agent Instructions

- Critical security rule: this backend is not a public API and must remain hidden behind the frontend/BFF.
- Preserve loopback-only or private-network-only exposure. Do not publish backend ports publicly or design browser-direct calls to this service.
- Authentication and session flow belongs at the frontend/BFF boundary unless the project explicitly changes architecture.
- Docker Compose may bind this service to `0.0.0.0` inside the container only for private Compose-network communication, not host or internet exposure.
- This service uses FastAPI, Python 3.12+, uv, Pydantic Settings, and pytest.
- Do not assume Django/Flask, pip/poetry, or a public API-server architecture unless the project explicitly changes.
