# Scholr — Handoff

**Last updated: 2026-07-08.** Practical "pick it up from here" note for the next
engineer/session. For the full map (stack, services, roadmap, team, doc catalog)
read [`docs/project-space/master-overview.md`](docs/project-space/master-overview.md) —
this file is the short version plus what's currently in flight.

---

## 1. Where the product is right now

- **Live:** https://scholr-in.vercel.app (Vercel project `scholr`, auto-deploys
  from `main`). `scholr-phi-opal.vercel.app` serves the same build.
- **MVP shipped Jul 6, 2026** — full E2E verified 10/10 on prod, AI included.
- **Auth = dev Clerk instance** (`sincere-lab-40`, `pk_test`/`sk_test`); ~100-user
  cap, "development" mode. **Production Clerk + custom domain `scholr.ed.co`
  deferred to Beta** (a `.vercel.app` URL can't hold prod-Clerk DNS).
- **AI runs on Groq** (Llama 3.3 70B `versatile`) — needs `GROQ_API_KEY`.
- **Every MVP + Beta feature is built.** What's left before **Beta (Aug 1, 2026)**
  is connecting money/messaging keys (Stripe, Razorpay, WhatsApp, Resend,
  Sentry/PostHog), production Clerk + domain, QA, demo video, flip off waitlist.
- Sign-up is behind a **waitlist** (`NEXT_PUBLIC_WAITLIST_MODE=true`) until launch.

Nothing about the web product's status changed on Jul 8 — that day was docs
hygiene, a live/mobile re-verification (both healthy), and the new native iOS app
below.

---

## 2. In flight — read before you commit

### 🚧 `mobile-native/` is built but **NOT committed** (untracked, `?? `)

A new **native SwiftUI iOS app** was created this session, parallel to (and
independent of) the shipped Capacitor app in `mobile/`. It reuses the **same
Next.js API** with **native Clerk** auth (session JWT as `Authorization: Bearer`).

- **Status:** builds green, launches, Clerk `AuthView` verified against the dev
  instance. Core surface only: Dashboard, Subjects, Attendance + bunk calculator,
  Tasks, Notes, Settings. AI / community / billing / WhatsApp remain web-only.
- **Its own docs:** [`mobile-native/README.md`](mobile-native/README.md) (usage)
  and [`mobile-native/HANDOFF.md`](mobile-native/HANDOFF.md) (engineer handoff —
  build steps, config, architecture, the OAuth fix, next steps).
- **Recent fixes (uncommitted):** (1) **the auth blocker** — the app was built
  unsigned, so Clerk couldn't write its device token to the iOS Keychain and every
  sign-in returned `401 "signed out"`; fixed by ad-hoc signing in `project.yml`
  (`CODE_SIGN_IDENTITY: "-"`, no Apple team needed). Email sign-up now reaches the
  real code step. (2) minor: removed a duplicate `.onOpenURL` in `RootView`.
  Details in `mobile-native/HANDOFF.md` §6.
- **To decide:** whether to commit it. `.gitignore` already excludes the
  generated `Scholr.xcodeproj/` + `.build/`, so a commit tracks only ~21 Swift
  sources + `project.yml` + docs. Suggested message:
  `feat(mobile-native): native SwiftUI iOS app (core surface, Clerk + shared API)`.
- **Last mile:** finishing a real sign-in needs the emailed code (email flow) or
  live Google creds (OAuth) — verified up to Clerk's "Check your email" step.

Everything else in the repo is committed and clean on `main`.

---

## 3. How to resume

```bash
# build/run ONLY from the local SSD — never the /Volumes SMB copy
cd /Users/nishhaamm/projects/scholr      # (this checkout: ~/Desktop/projects/scholr)

npm run dev            # web app → localhost:3000
npm run build          # prod build + typecheck (⚠️ kills a running dev server)
npm run lint
npm run db:studio      # browse Supabase

# native iOS app
cd mobile-native && xcodegen generate && open Scholr.xcodeproj   # ⌘R
```

Secrets live in `frontend/.env.local` (gitignored) and Vercel → project `scholr`
env vars. Template: `frontend/.env.example`. Checklist: `docs/KEYS_NEEDED.md`.

---

## 4. Next actions (in priority order)

1. **Decide on `mobile-native/`** — commit it (see §2) or leave untracked.
2. **Manually verify** the native OAuth fix (§2, last bullet).
3. **MVP finishers:** record demo video + one-pager; decide waitlist vs. open
   sign-up (`NEXT_PUBLIC_WAITLIST_MODE`). MVP can ship as-is on the dev Clerk URL.
4. **Beta blockers (Aug 1):** production Clerk + `scholr.ed.co` DNS; Stripe +
   Razorpay keys/webhooks (Razorpay approval is slow — start now); WhatsApp Meta
   approval (slow — start now); Resend + `CRON_SECRET`; Sentry + PostHog DSNs;
   cross-browser + Lighthouse (≥85) QA.

Full remaining list: `master-overview.md` §9 and `docs/EXECUTION_PLAN.md`.

---

## 5. Gotchas (the ones that bite)

1. **Never `npm run build` while `npm run dev` is running** — they share
   `frontend/.next`; fix with `rm -rf frontend/.next` then restart dev.
2. **Build only from the local SSD** (`~/projects/scholr`) — the SMB share
   corrupts `node_modules`.
3. **DB schema is canonical in `database/prisma/schema.prisma`** — edit there,
   then `npm run sync:schema` copies it to `frontend/prisma/`. `db:push` only when
   the schema actually changed.
4. **Vercel CLI runs from the repo root** (where `.vercel/project.json` lives).
5. **Automated Clerk sign-in:** the sign-up UI has a CAPTCHA — use a single-use
   sign-in token (`POST https://api.clerk.com/v1/sign_in_tokens`) →
   `/sign-in?__clerk_ticket=<token>`.
6. **Native iOS `-destination`:** `name=iPhone 16` is ambiguous on this machine
   (only Pro / Pro Max / 16e installed) — pass a concrete `id=<UDID>`.

More in `master-overview.md` §12.

---

## 6. Map / where to look next

| Need | Go to |
| --- | --- |
| Full status, stack, services, roadmap, team | `docs/project-space/master-overview.md` |
| Live trackers (tasks, bugs, changelog, worklog, decisions) | `docs/project-space/` |
| Scope authority (what's in Beta) | `docs/Scholr_PRD_BetaV1.md` + Sprint PRDs |
| Day-by-day history | `docs/EXECUTION_PLAN.md`, `docs/project-space/WORKLOG.md` |
| Claude Code working rules | `CLAUDE.md` |
| Native iOS app | `mobile-native/README.md` + `mobile-native/HANDOFF.md` |
| Capacitor app (shipped MVP mobile) | `mobile/` |
