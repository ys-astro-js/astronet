# Astronet Backend

Local-only FastAPI internal API for Astronet.

The React Router server is the Backend for Frontend boundary: it owns the Better Auth flow, browser-facing loaders/actions, and any frontend-specific orchestration. This FastAPI service sits behind it as a loopback-only internal API and must not be exposed on the public network.

The application defaults to loopback-only binding. In Docker Compose, the backend binds to `0.0.0.0` inside its container so the React Router BFF container can call it through the private Compose network. Do not publish this service's port publicly; deny inbound traffic from external networks, and allow only the outbound connections the internal API needs.

## Setup

```bash
uv sync
```

## Run

```bash
uv run astronet-backend
```

By default, the server binds to `127.0.0.1:8000`. `BACKEND_HOST` must resolve to a loopback address such as `127.0.0.1`, `localhost`, or `::1`.

For Docker Compose only, set `BACKEND_BIND_SCOPE=container` with `BACKEND_HOST=0.0.0.0`. This makes the backend reachable to the frontend container on the private Compose network, while remaining unreachable from the host or internet as long as no `ports` mapping is added.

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
| `BACKEND_BIND_SCOPE` | `loopback` | Use `container` only for an unpublished Docker service on a private Compose network. |
