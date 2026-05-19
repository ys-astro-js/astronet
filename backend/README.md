# Astronet Backend

Local-only FastAPI Backend for Frontend for the Astronet frontend.

The frontend owns the Better Auth flow. This backend starts as an internal BFF API surface and must not be exposed on the public network.

## Setup

```bash
uv sync
```

## Run

```bash
uv run astronet-backend
```

By default, the server binds to `127.0.0.1:8000`. `BACKEND_HOST` must resolve to a loopback address such as `127.0.0.1`, `localhost`, or `::1`; values such as `0.0.0.0` are rejected at startup.

## Test

```bash
uv run pytest
```

## Environment

Copy `.env.example` to `.env` when local overrides are needed.

| Variable | Default | Description |
| --- | --- | --- |
| `BACKEND_HOST` | `127.0.0.1` | Loopback-only bind host. |
| `BACKEND_PORT` | `8000` | Local server port. |
| `BACKEND_ENV` | `development` | Runtime environment label returned by status APIs. |
| `BACKEND_RELOAD` | `false` | Enable Uvicorn reload for local development. |
