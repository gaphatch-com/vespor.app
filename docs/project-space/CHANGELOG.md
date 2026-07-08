# Changelog

What shipped, newest first. One line per merge to `main`. Dates are merge dates.

_Format: `YYYY-MM-DD` · `type(scope): summary` · PR/commit._
_Last updated: 2026-07-09._

---

## 2026-07-09

- `feat(android-native)`: **new native Kotlin + Jetpack Compose Android app** — Android counterpart to the SwiftUI iOS app, at core-surface parity (Dashboard, Subjects, Attendance + bunk calculator ⭐, Tasks, Notes, Settings). Official Clerk Android SDK (`clerk-android-ui:1.0.32`) → Bearer JWT to the same `scholr-in.vercel.app` backend (shared auth + RLS, no backend change). Verified: `assembleDebug` green, installs + launches on an API-35 emulator, Clerk prebuilt `AuthView` presents against the dev instance. Toolchain: compileSdk 36 / AGP 8.10.1 / Kotlin 2.4.0 / Gradle 8.11.1 (all forced by the Clerk SDK). See `android-native/HANDOFF.md`.

- `docs`: full sync across `CLAUDE.md`/`BUILD_PLAN.md`/`EXECUTION_PLAN.md`/`PLATFORMS.md`/root `README.md` + `project-space/` — purge stale "Clerk keys = the blocker" framing, log the 3 missing mobile/BUG-014 commits, fix stale dates — `664c10e`
- ✅ **Post-deploy verification**: live site (both Vercel mirrors, 4 routes) + mobile app (fresh iOS Simulator build via `cap sync` + `cap run`) both re-checked healthy; BUG-014 fix confirmed still holding

## 2026-07-06 (MVP day)

- `docs(bugs)`: log **BUG-014** — iOS blank (Clerk handshake kicked to Safari), fixed — `0900086`
- `fix(mobile)`: allow Clerk/OAuth domains in the Capacitor WebView (`server.allowNavigation`) so the iOS app doesn't go blank — fixes **BUG-014** — `1b2c5d8`
- `chore(mobile)`: point Capacitor `server.url` at **scholr-in.vercel.app**; iOS build re-verified in the Simulator — `66b41d2`
- `infra`: primary URL → **scholr-in.vercel.app** (`scholr.vercel.app`/`scholr-app` were taken); `NEXT_PUBLIC_APP_URL` updated + redeployed
- `infra`: added `scholr.ed.co` to Vercel for the future production domain (DNS + prod Clerk deferred to Beta)
- ✅ **Full E2E on prod — 10/10** (auth, onboarding, subjects/notes/tasks, attendance, AI/Groq 5.4s, community, settings)
- `decision`: MVP ships on the **dev Clerk instance**; production Clerk moved to Beta

## 2026-07-04

- `feat(ai)`: switch AI provider **NVIDIA → Groq** (`llama-3.3-70b-versatile`, OpenAI-compatible drop-in) — **#43**
- `fix(ai)`: abort stuck provider calls at 45s (`AbortSignal.timeout`) instead of hanging to the ~300s function limit — **#42**
- `chore(ai)`: log upstream provider errors (status + body) to diagnose 502s — **#41**
- `fix(community)`: stream filter falls back to "All" for non-selectable streams (COMMERCE `<select>` fix) — **#40**
- `docs`: mark the old `frontend` Vercel project as deleted — `7f77d92`
- `fix(mobile)`: point Capacitor `server.url` at the canonical URL; last Aug 3 → Aug 1 — `aede80e`
- `docs`: sweep Beta date Aug 3 → Aug 1 and old Vercel URL → canonical (32 files) — `f2678e1`
- `docs(master-overview)`: full categorized catalog of every `docs/` file — `473446b`
- `docs`: move `master-overview.md` into `docs/` (later into `docs/project-space/`) — `c9ea430`
- `feat(admin)`: gate `/admin` with a Clerk email allowlist, drop the shared password — **#39**
- `docs`: `master-overview.md` — single-file project map — `df12a6b`

## 2026-07-03

- `feat(streams)`: stream-aware AI personas (all 5 AI routes) — PR 4/4 — **#37**
- `feat(streams)`: community stream stamping + filter + badge — PR 3/4 — **#36**
- `feat(streams)`: onboarding stream step + settings selector — PR 2/4 — **#38**
- `feat(streams)`: `StudentStream` enum + profile/community columns + plumbing — PR 1/4 — **#34**
- `docs`: `scholr-phi-opal.vercel.app` is canonical; Vercel fixes via API — **#33**
- `feat(admin)`: founder dashboard — waitlist, usage, sales pipeline — **#32**
- `feat(waitlist)`: pre-launch waitlist page + landing CTA swap — **#30**

## 2026-07-02

- `fix(ci)`: guard `SignOutButton` on `/settings`; audit check report-only — **#29**
- `docs`: track remaining CI/deploy follow-ups — **#28**
- `chore`: document `CRON_SECRET` in env templates — **#27**
- `ci`: grant gitleaks `pull-requests: read` — **#26**
- `fix(security)`: verify subject ownership on file upload — **#25**
- `fix(security)`: CSPRNG for WhatsApp OTP + re-sync plan docs — **#24**
- `feat(demo)`: demo-seed script + walkthrough (D33) — **#23**

---

_Earlier history: `git log` (61 commits from `4b6ab14` "D1: Next.js 14 scaffold"). This changelog starts detailed coverage at the pre-launch cycle (#23+)._
