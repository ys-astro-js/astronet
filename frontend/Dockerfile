FROM node:20-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json ./frontend/package.json

RUN pnpm install --frozen-lockfile

COPY frontend ./frontend

EXPOSE 5173

CMD ["pnpm", "--filter", "@astronet/frontend", "exec", "react-router", "dev", "--host", "0.0.0.0"]
