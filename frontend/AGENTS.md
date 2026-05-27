# Frontend Agent Instructions

- This package is the Astronet frontend: React Router 7, React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Better Auth, and Drizzle/PostgreSQL.
- It is part of the root pnpm workspace.
- The React Router server is the Backend-for-Frontend boundary. It owns browser-facing loaders/actions and the Better Auth flow.
- Treat the FastAPI backend as an internal API behind this frontend server, not as a browser-facing public API.
- Do not assume Next.js, npm/yarn, or replacement auth/ORM stacks unless the project explicitly changes.
