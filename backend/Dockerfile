FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

WORKDIR /app

ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy
ENV PATH="/app/.venv/bin:${PATH}"

COPY backend/pyproject.toml backend/uv.lock backend/README.md ./
COPY backend/src ./src

RUN uv sync --frozen --no-dev

EXPOSE 8000

CMD ["astronet-backend"]
