# Nisham — Work Playbook (Founder, CEO & Lead Full-Stack Developer)

**Your job:** two hats. As a **full-stack developer & tech lead** you build across the whole stack (frontend, backend, database, AI), own architecture and the hardest cross-cutting pieces (auth, billing, landing), and you **review every PR**. As **lead** you keep the team unblocked, the scope protected, and the dates safe.
Part of the Scholr team · See [`../WORK_PLAN.md`](../../WORK_PLAN.md) for the overall plan.

📁 **In this folder:** this playbook · [`TASKS.md`](./TASKS.md) (my tasks) · [`CHEATSHEET.md`](./CHEATSHEET.md) · [`NOTES.md`](./NOTES.md). Shared dev toolkit → [`../dev/`](../dev/).

---

## 1. What you own
- **Architecture & integration** — how the pieces fit; you make the call when there's a design question.
- **Code review** — every PR goes through you before it merges. You're the quality gate.
- **The hard, cross-cutting features** — auth, billing, the landing page, anything that touches everything.
- **The team** — the board, daily standups, clearing blockers, protecting scope and the timeline.

## 2. What you use (your tools & tech)
| Area | Tool |
|---|---|
| Everything the team uses | full stack (Next.js, Supabase, Prisma, etc.) |
| Auth | **Clerk** (middleware, webhook → DB sync) |
| Billing | **Stripe** (`@stripe/stripe-js`, `stripe`) → Razorpay in Beta |
| Gating | `src/lib/plan-gate.ts` (free vs Pro) |
| Code review & flow | **GitHub** (PRs, branch protection on `main`), CI |
| Project mgmt | **Jira `SCHOLV1`** (or GitHub Issues), the standup |
| Deploy | **Vercel** (with Sarosh) |

## 3. Where you work (files & folders)
```
src/middleware.ts                       ← Clerk route protection
src/app/(auth)/…                        ← sign-in / sign-up
src/app/api/webhooks/clerk/route.ts     ← user sync (exists)
src/app/api/webhooks/stripe/route.ts    ← you create (M6)
src/app/api/billing/stripe/…            ← checkout, portal (M6)
src/lib/plan-gate.ts                    ← you create (M6)
src/app/pricing/page.tsx                ← you create (M6)
src/app/page.tsx                        ← landing (M7, with Affan)
src/components/layout/providers.tsx     ← cross-cutting providers
```

## 4. What you do — two tracks

### Track A — Lead the team (every day)
1. **Set up the board:** turn the MVP phases (M0–M7) and sprint PRDs into cards — *title · owner · acceptance criteria · due date.*
2. **Run the daily standup (10 min):** each person says *done / doing / blocked*. Your #1 job is to **clear blockers same-day.**
3. **Review every PR:** check it matches the PRD, the build is green, no secrets, follows the style. Merge it. Keep `main` always shippable.
4. **Protect scope:** if something isn't in the PRD, it waits. Guard **MVP July 6 / Beta Aug 3**.
5. **Unblock:** get keys to Sarosh, make architecture calls fast, pair with whoever's stuck.

### Track B — Build the hard pieces
- **M0 (with Sarosh):** get all keys (Supabase, Clerk), verify **Clerk auth end-to-end** once the DB is live; confirm the webhook fires.
- **M6 — Billing:** Stripe checkout (`/api/billing/stripe/checkout`), webhook handler → updates `subscriptions`, customer portal, **`plan-gate.ts`** (free vs Pro), the **pricing page**. Full spec: [`../Scholr_Sprint4_PRD.md`](../../Scholr_Sprint4_PRD.md) Day 23.
- **M7 — Landing + ship:** investor-quality landing page (with Affan), final QA, **production deploy**, custom domain, seed a demo account.
- **Beta:** Razorpay (Day 24 spec), and oversee WhatsApp/community/monitoring.

## 5. When (timeline)
- **Track A is continuous** — every day from now.
- **M6 billing** is mid-MVP; **M7 landing + deploy** closes the MVP.
- Authoritative schedule: [`../EXECUTION_PLAN.md`](../../EXECUTION_PLAN.md). Targets: **MVP July 6 · Beta Aug 3.**

## 6. How the team's flow works (you enforce it)
- **Branch + PR per task**, you review & merge. **Branch protection on `main`** so nothing lands unreviewed.
- **Build stays green:** `npm run lint` + `npm run build` + `npm run db:validate` pass before "done".
- **Quality gates** at the end of each sprint and before any prod deploy: run `/code-review high` + `/security-review`. Focus: auth gaps, **RLS/IDOR** (one user reading another's data), webhook signature verification, `NEXT_PUBLIC_` secret leaks, AI rate-limit bypass. (See [`../../AGENTS.md`](../../../AGENTS.md).)

## 7. Who you coordinate with (and what to watch)
- **Sarosh** — make sure M0 (DB + deploy) lands first; he's the unblocker, so unblock *him* first (keys).
- **Ayham ↔ Affan** — make sure they **agree API shapes before building**; that's where small teams stall.
- **All** — keep PRs small; a giant merge is a red flag, push back on it.

## 8. Your definition of "a good week"
Every task has one owner and one clear "done" · nobody was blocked for more than a day · `main` stayed green and shippable · PRs were small and reviewed within a day · you protected the scope and the date.

> Reminder: as a first-time lead, your value isn't writing the most code — it's that the **other three are never stuck** and the **bar stays high**. Build the hard pieces, but the team comes first.

---

*Scholr · Nisham's Playbook · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
