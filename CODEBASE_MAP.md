# CODEBASE_MAP — where things live

> Target-state map — reflects the organization after the 2026-08-17 restructure completes. See the table's rows for which folders exist today.

Read this before touching code. Feature code lives in `frontend/src/features/<feature>/`;
shared code in `lib/` or `components/`. `app/` is Next routing ONLY (never add logic there).

| Folder | Owns | Notes |
|---|---|---|
| `frontend/src/app/` | routes + API handlers | Next convention; `app/api/*` validates + delegates |
| `frontend/src/features/*` | per-feature components/hooks/schemas | see spec §1 |
| `frontend/src/lib/auth` | api-auth, admin-auth, rate-limit, plan-gate, bridge-auth | every API route starts here |
| `frontend/src/lib/ai` | DeepSeek client (anthropic.ts), ai-rate-limit, groq, stream-persona | one swappable AI client |
| `frontend/src/lib/attendance` | bunk-calculator, sessions | the ONLY attendance counting code |
| `frontend/src/lib/time` | ist-time | all day-dependent UI goes through this |
| `frontend/src/lib/payments` | stripe, razorpay | guarded no-ops until keys exist |
| `frontend/src/lib/notifications` | digest, digest-render, email, notify | one payload, three renders |
| `frontend/src/lib/integrations` | telegram, whatsapp, supabase, supabase-server, analytics | guarded services |
| `frontend/src/lib/utils.ts` | cn() | |
| `frontend/src/components/ui` | shadcn primitives | add with `npx shadcn@2 add` |
| `frontend/src/components/layout` | shell: sidebar, topbar, providers | |
| `frontend/src/components/shared` | async-states, hub-section, stream-picker | |
| `frontend/src/store`, `frontend/src/types` | Zustand store, shared types | |
| `database/` | Prisma schema + migrations | schema edits → `npm run db:migrate` → `npm run sync:schema` |
