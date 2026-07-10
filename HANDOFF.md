# Scholr — Handoff

**Last updated: 2026-07-10.** Practical "pick it up from here" note for the next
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
- **Mobile is now native-only.** The Capacitor WebView wrapper (`mobile/`) was
  **removed Jul 9** — `mobile-native/` (SwiftUI iOS) and `android-native/`
  (Kotlin/Compose) are the mobile path, both committed and building green.

---

## 2. What changed since the last handoff (Jul 8 → Jul 9)

A lot landed in one day. In commit order:

1. **`feat(mobile-native)`** (`a8b066e`) — the native SwiftUI iOS app (previously
   untracked) was **committed**. Core surface: Dashboard, Subjects, Attendance +
   bunk calculator, Tasks, Notes, Settings. Native Clerk iOS SDK auth.
2. **`feat(android-native)`** (`ef55ea0`) — a **new native Kotlin + Jetpack
   Compose Android app**, built from scratch to the same spec as iOS, committed
   directly (not left untracked). Official Clerk Android SDK. `assembleDebug`
   green, installs + launches on an API-35 emulator.
3. **`perf`** (`6d8ef9a`) — cross-platform performance pass: `Cache-Control`
   headers on every GET API route, an in-memory 5-min auth cache (clerkId→userId,
   skips a DB lookup on ~95% of calls), a new batch endpoint
   `GET /api/attendance/summary` (replaces N+1 per-subject calls), 4 composite DB
   indexes on hot query patterns, and an iOS-side `URLCache` + in-memory response
   cache. Frontend got a matching `useAttendanceSummary()` hook.
4. **`docs`** (`66f30a2`) — added `docs/ABOUT.md` (public "About" page source
   content) and `docs/DESIGN_BRIEF.md` (a paste-into-Claude design prompt with
   exact brand tokens + a full page checklist across web/iOS/Android). Also
   added `mobile-native/Scholr/Support/DataStore.swift` — a centralized SwiftUI
   data-store scaffold (SWR caching, optimistic mutations, dedup, prefetch) —
   **written but not yet wired into any view** (still true as of this writing;
   see `mobile-native/HANDOFF.md` §7).
5. **`chore`** (`8e983e7`) — **removed the Capacitor WebView app** (`mobile/`,
   both iOS and Android shells) now that native replacements exist for both
   platforms; swept `mobile`-references out of `CLAUDE.md`, `README.md`,
   `BUILD_PLAN.md`, `PLATFORMS.md`, `EXECUTION_PLAN.md`, and most
   `project-space/` trackers.

**This session (Jul 10) on top of that:**
- Fixed a real bug in `frontend/src/app/api/attendance/summary/route.ts`
  (from the perf commit): a dead `attendanceSetting.findMany({ subjectId: {
  in: [] } })` query sat inside the "parallel" `Promise.all` doing nothing
  (always empty), while the *real* settings query ran sequentially afterward —
  defeating the parallelism the code comment claimed and tripping
  `no-unused-vars` in lint. Reworked to fetch subjects first, then records +
  the real settings query in parallel. `npm run lint` and `npm run build` are
  both clean again.
- Reverted a stray uncommitted edit in `SettingsView.swift` that changed the
  version-string fallback from `"0.1.0"` to `"V0.1.0"` (inconsistent with
  `project.yml`'s `MARKETING_VERSION: "0.1.0"` and the `v0.1.0` release tag).
- Full doc sweep — this file, `mobile-native/HANDOFF.md`, and the
  `docs/project-space/` trackers (`TASKS.md`, `CHANGELOG.md`, `WORKLOG.md`,
  `FEATURES.md`, `areas/frontend.md`, `areas/backend.md`, `areas/database.md`)
  were behind the Jul 9 work above; brought current. `docs/README.md` and
  `master-overview.md`'s doc catalog didn't list `ABOUT.md` / `DESIGN_BRIEF.md`
  yet — added. `docs/EXECUTION_PLAN.md` still ended on a stale "Clerk keys are
  the blocker" line that contradicted the rest of the doc — fixed.

Everything in the repo is now committed and clean on `main` **except** the two
code fixes above (attendance summary route + reverted Swift version string),
which are uncommitted working-tree changes pending your review.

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

# native Android app
cd android-native
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
./gradlew :app:assembleDebug
```

Secrets live in `frontend/.env.local` (gitignored) and Vercel → project `scholr`
env vars. Template: `frontend/.env.example`. Checklist: `docs/KEYS_NEEDED.md`.

---

## 4. Next actions (in priority order)

1. **Review + commit the two pending fixes** (attendance/summary route logic,
   SettingsView.swift version string) — see §2.
2. **Wire up `DataStore.swift`** (iOS) or drop it — it's currently dead code,
   written but unused by any view (§2, item 4).
3. **MVP finishers:** record demo video + one-pager; decide waitlist vs. open
   sign-up (`NEXT_PUBLIC_WAITLIST_MODE`). MVP can ship as-is on the dev Clerk URL.
4. **Beta blockers (Aug 1):** production Clerk + `scholr.ed.co` DNS; Stripe +
   Razorpay keys/webhooks (Razorpay approval is slow — start now); WhatsApp Meta
   approval (slow — start now); Resend + `CRON_SECRET`; Sentry + PostHog DSNs;
   cross-browser + Lighthouse (≥85) QA.
5. **Native mobile parity (deferred):** AI tools, community library, billing,
   WhatsApp on both `mobile-native/` and `android-native/` — web-only for now.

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
7. **Native Android toolchain is locked** — compileSdk 36 / AGP 8.10.1 / Kotlin
   2.4.0 / Gradle 8.11.1, all forced by the Clerk Android SDK. Don't downgrade
   any of them; see `android-native/HANDOFF.md` §5.
8. **There is no `mobile/` anymore** — if you see a doc or script reference it,
   it's stale; the Capacitor app was deleted Jul 9 (`8e983e7`).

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
| Native Android app | `android-native/README.md` + `android-native/HANDOFF.md` |
| Public About page + design brief | `docs/ABOUT.md`, `docs/DESIGN_BRIEF.md` |
