# backend: the server for the phone apps

The API routes the iPhone and Android apps use, with no website around them. Option A of `docs/BACKEND_PROPOSAL.md` (VAS-137).

**Not deployed yet.** vespor.app still runs `frontend/`.

## Where to make changes

Until the website is deleted (VAS-138), the same code lives in `frontend/src` and `backend/src`. Edit `frontend/`, then:

```bash
npm run backend:sync
```

CI runs `npm run backend:check` and fails if the two differ. The list of routes is in `scripts/sync-backend.mjs`.

Only these belong to `backend/`: `middleware.ts`, `app/api/health`, `app/(pages)`, `app/layout.tsx`, `app/globals.css`.

## Commands

```bash
npm run dev:api                 # local server on :3100, local database, no sign-in
npm run test -w backend
npm run build -w backend
npm run db:backup               # copy of the database to ~/Vespor-backups
```

## Rules

- Everything needs a signed-in student unless `middleware.ts` lists it as public.
- Every query filters by the signed-in student's id. That filter is the protection; the database connection bypasses row-level security.
- The database schema is `database/prisma/schema.prisma`. There is no second copy here.

## Deploying (needs the founder's go-ahead)

1. New Vercel project, root directory `backend`, "include files outside the root directory" on.
2. Same environment variables as the current project, against a **test** database first.
3. Try the iPhone app on the test address, then move vespor.app over. The old project stays for an instant switch back.
