# Nisham — Cheatsheet (Full-Stack / Lead Dev)

Quick reference for the lead/architecture/billing work. Full conventions: [`../dev/`](../dev/) and [`../../../AGENTS.md`](../../../AGENTS.md).

---

## Commands
```bash
npm run dev            # local dev (localhost:3000)
npm run lint           # must pass before merge
npm run build          # must pass (also type-checks)
npm run db:studio      # inspect the database
```

## My key files
| File | What |
|---|---|
| `src/middleware.ts` | Clerk route protection |
| `src/app/api/webhooks/clerk/route.ts` | user sync (exists) |
| `src/app/api/webhooks/stripe/route.ts` | Stripe events → subscriptions |
| `src/app/api/billing/stripe/…` | checkout + portal |
| `src/lib/plan-gate.ts` | free vs Pro gating |
| `src/app/pricing/page.tsx` | pricing page |
| `src/app/page.tsx` | landing page |

## PR review — what I check (fast)
1. Does it match the PRD / acceptance criteria?
2. **No data leaks** — every query scoped to the user (RLS/IDOR)?
3. **No secrets**; webhooks verify signatures?
4. Build green; tokens used (no hardcoded colors); small PR?
> Full list: [`../dev/CODE_REVIEW_CHECKLIST.md`](../dev/CODE_REVIEW_CHECKLIST.md)

## Security focus (every sprint + before deploy)
`/code-review high` + `/security-review` → auth gaps · RLS/IDOR · webhook signatures · `NEXT_PUBLIC_` secret leaks · AI rate-limit bypass.

## Stripe (test) keys needed (M6)
`STRIPE_SECRET_KEY` · `STRIPE_PUBLISHABLE_KEY` · `STRIPE_WEBHOOK_SECRET` · `STRIPE_PRICE_MONTHLY` · `STRIPE_PRICE_YEARLY`
Test card: `4242 4242 4242 4242`.

## Deploy
Vercel (with Sarosh) → set env vars → deploy → verify webhooks fire → custom domain.
