# 🔌 backend/ — API Server (Express)

**Owner:** Nisham · **Workspace:** `backend` · its own `package.json`.

A standalone backend API server. **Scaffolded and ready to grow into.**

> ⚠️ **Important during the migration:** the existing API routes still live in **`../frontend/src/app/api/`** (so the app keeps working). New/migrated backend endpoints go **here**. Move routes over **incrementally** — don't rip them out of the frontend all at once.

## Structure
```
backend/
├── package.json          (express, @vespor/database, tsx, typescript)
├── tsconfig.json
└── src/
    └── index.ts          health check + where your routes go
```

## Commands
```bash
# from the repo root:
npm run dev:api          # start the backend (http://localhost:4000)
# or:  npm run dev -w backend
npm run build -w backend
```

## How to add an endpoint
Import the shared DB client and add a route in `src/`:
```ts
import { prisma } from "@vespor/database"
app.get("/api/subjects", async (_req, res) => {
  const subjects = await prisma.subject.findMany()
  res.json(subjects)
})
```
Every route: authenticate → validate → query **scoped to the current user** (no data leaks) → JSON.

📋 Playbook: [`../docs/team/nisham/`](../docs/team/nisham/README.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
