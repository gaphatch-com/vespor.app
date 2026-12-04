# TRD: Vespor web beta

Status: draft for review. Facts checked against `main` at `a41f63e`,
4 December 2026. Product side: [Vespor_PRD_WebBeta.md](./Vespor_PRD_WebBeta.md).

## System

Browser, then a Next.js 15 app (React 19, Tailwind 4) on Vercel, serving pages
and API routes, then Supabase Postgres through Prisma 6. Clerk 6 handles sign-in
and sends user events to a signed webhook. The schema is canonical in
`database/prisma/schema.prisma` (82 models, many for features outside the beta).

## Access control

| Layer | Behaviour |
| --- | --- |
| Middleware | Private unless a route is listed as public |
| Launch gate | On unless `LAUNCH_GATE=off`; only `ADMIN_EMAILS` and `BETA_EMAILS` pass; fails closed; results cached 5 minutes |
| Beta scope | Unless `NEXT_PUBLIC_FILES_AND_AI=true`, AI routes and upload posts return 403 `not_in_beta` |
| Retired routes | Old student pages redirect to `/launching-soon`; `/onboarding` does too outside development |
| Web sign-up | Redirects to `/waitlist` unless in development with `NEXT_PUBLIC_WEB_BETA=true` |
| Route handlers | The real authorization: every query is scoped to the current user |

## API requirements

Every route: configuration guard, current user, rate limit, strict Zod
validation, user-scoped query.

| Rate limit tier | Requests per minute |
| --- | --- |
| read | 60 |
| sync | 120 |
| write | 20 |
| autosave | 60 |
| upload | 10 |
| ai | 10 |
| publicForm | 5 |
| publicRead | 30 |
| webhook | 100 |
| cron | 10 |
| authFailure (one shared bucket per route) | 20 |

Limits are held in memory per serverless instance, so they are not a
cross-instance guarantee.

## Data requirements

- Schema changes only through Prisma Migrate. CI fails on drift or when the two
  schema copies differ.
- Row-level security is a second layer; the app connection bypasses it.

## Quality gates in CI

Install, lint, unit tests, API contract check, design token check, type check for
frontend and backend, schema validation, migration drift gate, schema copy check,
build, secret scan, dependency audit.

## Known constraints

- `.env.local` points at production.
- `LAUNCH_GATE=off` also opens the web workspace to every signed-in user.
- Opening web sign-up to the beta cohort needs a decision and a code change.
- The native apps now receive 403 on AI and upload routes.

## Targets to agree

Availability, response times, error rate and backup restore time are not defined.
