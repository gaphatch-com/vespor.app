# 🎨 frontend/ — Next.js App (UI)

**Owner:** Affan (with Nisham) · **Workspace:** `frontend` · its own `package.json`.

This is the Vespor web app (the UI students use). It's a standalone workspace in the monorepo.

## Structure
```
frontend/
├── package.json          (frontend's own dependencies)
├── next.config.mjs · tsconfig.json · tailwind.config.ts · postcss.config.mjs
├── .env.local            (frontend env — Clerk, Supabase public, etc.)
└── src/
    ├── app/              pages + (for now) API routes
    │   ├── (dashboard)/ (onboarding)/ (auth)/
    │   └── api/          ← API routes live here today (migrating to /backend over time)
    ├── components/       UI — ui/ layout/ dashboard/ subjects/ notes/ attendance/ flashcards/ quiz/ community/ files/ tasks/
    ├── hooks/ store/ styles/ types/ lib/
    └── middleware.ts
```

## Commands
```bash
# from the repo root:
npm run dev        # start the app (localhost:3000)
npm run build
npm run lint
# or scope explicitly:  npm run dev -w frontend
```

## Rules
Design tokens only (no hardcoded hex) · `npx shadcn@2 add` for components · build against mock data first, then wire the API · loading/empty/error states + mobile.

📋 Playbook: [`../docs/team/affan/`](../docs/team/affan/README.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
