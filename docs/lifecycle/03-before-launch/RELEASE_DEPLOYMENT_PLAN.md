# Release & Deployment Plan — Scholr

_Phase 3 · Before launching · Owner: Eng · Status: living_

## Environments

| Env | Host | Purpose |
|-----|------|---------|
| Local | Local SSD `/Users/nishhaamm/projects/scholr` | Dev (never the SMB share — it corrupts node_modules). |
| Preview | Vercel preview deploys | Per-PR verification. |
| Production | Vercel (`frontend-ashen-nu-40.vercel.app`) + Supabase `jhzlyipurjooqclnlijk` | Live. |

## Branch & release strategy

- `main` = production. Feature work on branches → PR → preview → review → merge.
- Merges to `main` auto-deploy to production on Vercel.
- Commit/push only when intended; end commit messages with the Co-Authored-By trailer.

## Pre-deploy checklist

- [ ] `npm run build` (type-check) + `npm run lint` clean locally.
- [ ] `npm run sync:schema` run if schema changed; migration applied.
- [ ] Env vars present in Vercel for any new key; no secret in `NEXT_PUBLIC_`.
- [ ] Quality gates green (code-review + security-review).
- [ ] Preview deploy smoke-tested.

## Deploy procedure

1. Merge PR to `main`.
2. Vercel builds + deploys automatically.
3. Watch build logs; confirm deploy succeeds.
4. Run production smoke test (below).
5. Watch Sentry + PostHog for 30–60 min.

## Database migrations

- Schema canonical in `database/prisma/schema.prisma`; run migration, then `npm run sync:schema`.
- Prefer **expand → migrate → contract** for backwards-compatible changes.
- **Always** confirm RLS policy exists for any new table before it goes live.
- Verify Supabase backup before destructive migrations.

## Production smoke test (post-deploy)

- [ ] Home + sign-in load.
- [ ] Create subject → save note → upload file.
- [ ] Mark attendance → bunk projection renders.
- [ ] One AI tool returns output.
- [ ] Billing checkout opens (test mode / small live check).
- [ ] No new Sentry errors spiking.

## Rollback

- Vercel: instant rollback to previous deployment (Deployments → Promote previous).
- DB: restore from Supabase backup if a migration caused data issues (coordinate — may lose recent writes).
- Full procedure in [../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md](../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md).

## Secrets & config

- Managed in Vercel project env (Production/Preview separated).
- Rotate any key suspected leaked; never commit `.env.local`.

## Release cadence (beta)

- Ship small, frequent, reversible changes.
- Freeze non-critical deploys on launch day except hotfixes.

---

Related: [LAUNCH_READINESS_CHECKLIST.md](LAUNCH_READINESS_CHECKLIST.md) · [../04-during-launch/LAUNCH_DAY_RUNBOOK.md](../04-during-launch/LAUNCH_DAY_RUNBOOK.md) · `docs/DEVOPS.md`.
