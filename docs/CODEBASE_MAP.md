# Codebase Map — Monorepo Structure

**Scholr is now a monorepo** (npm workspaces): the frontend, backend, database, and AI are **separate packages**, each with its own `package.json`. One `npm install` at the root sets all of them up.

> Build in **your** workspace; coordinate at the edges (API shapes). Run everything with the root commands.

---

## The structure

```
scholr/                      ← repo root (workspace manager)
├── package.json             workspaces + root commands
├── frontend/                🎨 Next.js app (UI)            — Affan
│   ├── package.json
│   └── src/  (app, components, hooks, store, lib, types, middleware)
├── backend/                 🔌 Express API server          — Ayham
│   ├── package.json
│   └── src/index.ts
├── database/                🗄️ Prisma + schema             — Ayham
│   ├── package.json
│   ├── index.ts             → import { prisma } from "@scholr/database"
│   └── prisma/  (schema.prisma, seed.ts, rls.sql, storage.sql)
├── ai/                      🤖 Shared AI logic (@scholr/ai) — Sarosh
│   ├── package.json
│   └── src/index.ts
├── mobile-native/           📱 Native SwiftUI iOS app (not an npm workspace)
├── android-native/          🤖 Native Kotlin/Compose Android app (not an npm workspace)
├── cloud/                   ☁️ Infra notes (Supabase/Vercel) — Sarosh
└── docs/                    all documentation
```

> `mobile-native/` and `android-native/` are **independent, self-contained apps** — Xcode/Gradle projects, not npm workspaces, not registered in root `package.json`. Both talk to the same `frontend/` API over HTTPS with native Clerk SDKs; no backend changes needed for either. (The original `mobile/` Capacitor WebView workspace that used to live here was removed 2026-07-09 — see `docs/PLATFORMS.md`.)

## Who owns what

| Workspace | Owner | What's inside | Import as |
|---|---|---|---|
| **`frontend/`** | Affan (+ Nisham) | The Next.js web app — all UI | — (the app) |
| **`backend/`** | Ayham (+ Nisham) | Express API server | — (the server) |
| **`database/`** | Ayham (+ Sarosh) | Prisma schema + client | `@scholr/database` |
| **`ai/`** | Sarosh | Claude/OpenAI logic | `@scholr/ai` |
| **`cloud/`** | Sarosh | Hosting, deploy, env (notes) | — |

## Commands (run from the repo root)
```bash
npm install        # installs ALL workspaces (one command)
npm run dev        # start the frontend (localhost:3000)
npm run dev:api    # start the backend (localhost:4000)
npm run build      # build the frontend
npm run db:migrate # database (subjects, etc.)
npm run db:seed · db:studio · db:validate · db:generate
```

---

## ⚠️ During the migration — read this
- **API routes currently live in `frontend/src/app/api/`** (so the app keeps working). The `backend/` server is scaffolded; we move routes there **incrementally**, not all at once.
- **AI logic** goes in the `ai/` package; the AI **endpoints** stay as Next routes in `frontend/src/app/api/ai/` and import from `@scholr/ai`.
- **Path note for older docs:** anywhere the playbooks/cheatsheets say `src/...`, it now means **`frontend/src/...`**; `prisma/` is now **`database/prisma/`**.

## How to avoid collisions
- Stay in **your** workspace.
- Frontend ↔ backend: agree the API request/response shape (in `frontend/src/types`) **before** building, then build in parallel.
- **Nisham (full-stack)** works across all workspaces and reviews everything.

> A note on `node_modules`: with npm workspaces there's **one shared `node_modules` at the root** (npm de-duplicates dependencies) and each workspace is linked into it. That's the standard, efficient setup — each package still has its own `package.json` and dependency list.

See your folder: [`team/affan/`](./team/affan/README.md) · [`team/ayham/`](./team/ayham/README.md) · [`team/sarosh/`](./team/sarosh/README.md) · [`team/nisham/`](./team/nisham/README.md)

---

*Scholr · Codebase Map · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
