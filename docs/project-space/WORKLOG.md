# Work Log

A dated journal of work sessions — what was done, decided, found, and what's next. The narrative behind the changelog. Newest first.

_Add an entry at the end of each work session._
_Last updated: 2026-07-09._

---

## 2026-07-09 — Native Android app built + verified

- **Built `android-native/` — a ground-up native Kotlin + Jetpack Compose (Material 3) Android app**, the Android counterpart to the SwiftUI `mobile-native/` iOS app. Independent workspace; web, Capacitor, and iOS untouched. Ported the iOS app's exact spec: models/DTOs, `ApiClient` (OkHttp + Clerk Bearer token + kotlinx.serialization), MD3 design tokens (light+dark), the bunk-calculator math, and the full core surface — Dashboard, Subjects (+detail), Attendance + **bunk calculator** ⭐, Tasks, Notes, Settings. ~30 Kotlin files.
- **Auth via the official Clerk Android SDK** (`com.clerk:clerk-android-ui:1.0.32`) — researched the API from the SDK source (`Clerk.initialize`, `Clerk.userFlow`/`isInitialized`, `session.fetchToken().jwt`, `Clerk.auth.signOut()`, prebuilt `AuthView`, `UserButton`). Session JWT → `Authorization: Bearer` on every request, so the same Next.js middleware + Supabase RLS apply with **no backend change**. Dev publishable key ships in `gradle.properties` (safe to embed; blank ⇒ setup screen — mirrors the web/iOS "guard until keys exist" convention).
- **Compiled + verified on-device.** Set up the toolchain from scratch (installed SDK platforms 35/36 + build-tools, generated the Gradle wrapper, pinned Gradle to the JBR 21 JDK). Iterated the build to green through three forced upgrades — all driven by the Clerk SDK: **compileSdk 35 → 36** (AGP error: deps require ≥ 36), **AGP 8.7.3 → 8.10.1** (8.7 caps compileSdk at 35), **Kotlin 2.0.21 → 2.4.0** (Clerk artifacts carry Kotlin-2.4 metadata an older compiler can't read) + the `kotlinOptions → compilerOptions` DSL migration and a packaging-exclude for a duplicate `MANIFEST.MF`. Final: `assembleDebug` → **BUILD SUCCESSFUL** (`app-debug.apk`, 27 MB). Installed + launched on an API-35 emulator → renders the branded signed-out screen; tapping *Sign in* presents Clerk's prebuilt `AuthView` against the **dev** instance ("Development mode", email + Google). Same verification bar as iOS — a real sign-in still needs a manual email code / Google tap.
- **Docs:** `android-native/HANDOFF.md` (build/run, the locked version matrix + why each is load-bearing, architecture, next steps) + `README.md`. Synced the trackers (`areas/mobile.md`, CHANGELOG, this file).
- **Next:** complete a manual sign-in + smoke-test the signed-in tabs on prod; then feature parity (AI/community/billing/WhatsApp) as new `feature/` packages; real fonts + launcher icon; release signing.

## 2026-07-08 — Doc sync + live/mobile re-verification

- **Full doc sweep.** Scanned the repo against the last 3 unlogged commits (mobile `server.url` repoint, Clerk/OAuth WebView allowlist fixing BUG-014, the BUG-014 log entry) and found several trackers still describing pre-Jul-3 state: `CLAUDE.md`, `BUILD_PLAN.md`, and `EXECUTION_PLAN.md` all still framed **Clerk keys as "the one blocker"** and Supabase as "not yet connected" — stale since Jul 3. `PLATFORMS.md` still called `mobile/` unscaffolded "Phase 2" work despite it being built and Simulator-verified. `CHANGELOG.md`/this file were missing the 3 commits above. Several "Last updated" headers said 2026-07-04 while already containing 07-06 content. Root `README.md` still said "July 31, 2026" (missed the earlier Aug 3→Aug 1 sweep). `master-overview.md` still listed "delete the deprecated Vercel project" as remaining even though it's done. Fixed all of it — 15 files, commit `664c10e`.
- **Verified the live deploy.** Confirmed via the Vercel API that the deployment for `664c10e` is `READY`/`production`; `scholr-in.vercel.app` and `scholr-phi-opal.vercel.app` both return 200, spot-checked `/`, `/sign-in`, `/waitlist`, `/pricing`. Expected — the commit was docs-only, touched no app code.
- **Re-verified the mobile app.** Ran `npx cap sync ios` (config synced cleanly, including the BUG-014 `allowNavigation` fix and the `scholr-in.vercel.app` URL) then `npx cap run ios` against a booted iPhone 16 Simulator — build + deploy succeeded, screenshot confirmed the landing page renders in-app (not the BUG-014 blank-screen failure mode), and a log-stream check turned up no WebKit navigation errors.

## 2026-07-06 — MVP verification + URL + Clerk decision + mobile fix

- **Full E2E on production → 10/10.** Auth, onboarding (5-step), subjects/notes/tasks (all persisted), attendance+bunk, AI (Groq, explainer 200 in 5.4s with real content), community, settings + stream change. The MVP app is verified launch-ready. Test user cleaned up.
- **Production Clerk setup started, then scoped down.** Established that production Clerk needs a domain with controllable DNS — a `.vercel.app` can't do it. Added `scholr.ed.co` to Vercel (needs `A scholr → 76.76.21.21` + Clerk prod instance + `pk_live`/`sk_live` + webhook). **Decision: MVP ships on the dev Clerk instance; production Clerk → Beta.**
- **Cleaner MVP URL.** `scholr.vercel.app` / `scholr-app` taken → claimed **`scholr-in.vercel.app`** (fits India-first). Verified it serves + Clerk auth works on it; set `NEXT_PUBLIC_APP_URL` to it + redeployed.
- **Mobile: repointed + fixed.** Repointed Capacitor `server.url` at the new canonical `scholr-in.vercel.app` (`66b41d2`) and rebuilt for the Simulator — found the iOS app rendering **blank** (**BUG-014**): the WebView only allows in-app navigation to the server host, so it cancelled the Clerk dev-browser handshake's cross-domain redirect (`*.clerk.accounts.dev`) and kicked it to Safari. Fixed with `server.allowNavigation` for Clerk/Turnstile/OAuth domains (`1b2c5d8`); verified rebuilt + relaunched with cleared cookies — renders in-app, Safari no longer launches. See `areas/mobile.md`.
- Updated all trackers (master-overview, ROADMAP, TASKS, LAUNCH_CHECKLIST, DECISIONS, RISKS, BUGS, CHANGELOG, areas/mobile) + team TASKS to reflect the above.
- **Open before a full launch:** demo video + one-pager; waitlist-vs-open decision. Neither blocks the app.

## 2026-07-04 — Streams stack, admin auth, reviews, AI provider migration

**Shipped the full student-streams feature (4 PRs, merged + live):**
- #34 schema (`StudentStream` enum + `StudentProfile.stream` + `CommunityFile.stream` + `getCurrentStream`), #38 onboarding stream step + settings selector, #36 community stamping/filter/badge, #37 stream-aware AI personas across all 5 AI routes.
- Each verified end-to-end against the running app (real Clerk sign-ins via sign-in tokens, real uploads, AI echoing the persona back). Merged the stack in order; handled a GitHub quirk where a squash-merge closed a downstream PR (recreated it as #38).

**Admin auth → Clerk email allowlist (#39):** dropped the shared `ADMIN_SECRET` password (weak, no rate limit) for `ADMIN_EMAILS`; deleted the password login/logout routes. Verified signed-out / non-admin / allowlisted paths on prod; confirmed the founder can log in with `devc.nisham@gmail.com`.

**Reviews:** `/security-review` on the streams diff → **clean**. `/code-review high` → **1 finding** (community COMMERCE `<select>` edge, BUG-002) → fixed in **#40**, verified.

**Docs + infra housekeeping:** swept stale **Aug 3 → Aug 1** Beta date and old Vercel URL → canonical across 32 files; **deleted the deprecated `frontend` Vercel project** (old URL now 404s); fixed the mobile Capacitor `server.url` (BUG-006). Built `master-overview.md` (single-file map) + full doc catalog; later moved it into this `project-space/`.

**Production E2E pass:** drove a fresh user through every flow on prod. **10/11 working** (auth, onboarding, subjects, notes, tasks, attendance, community, settings, stream change — all persisted). **1 blocker found:** AI down (BUG-004).

**AI outage → fixed (NVIDIA → Groq):** diagnosed via added upstream logging (#41) — NVIDIA returned `401` (bad key). Refreshed key → NVIDIA then *hung* on completions (5-min → 504). Added a 45s timeout guard (#42). Swapped provider to **Groq** (#43, drop-in). Verified generating on prod: explainer 200 in ~10s with real content, flashcards created a 3-card deck.

**Dependabot triage:** closed 4 majors incompatible with the pinned stack (Next 16, React 19, Tailwind-merge 3, TS 6); held the minor group + GH-Actions bumps for post-MVP.

**Set up this project-space** tracking hub.

**Next:** production Clerk instance + `CLERK_WEBHOOK_SECRET`; full E2E re-run with AI live; demo video/one-pager; start Razorpay + WhatsApp applications (slow approvals).

## 2026-07-03 — Streams kickoff + founder decisions

- Founder meeting: **India-only** launch; student "modes" = **Engineering (MVP)** + **Medical (Beta)**, Commerce deferred. Positioning: "academic second brain for Indian engineering students."
- Shipped waitlist page (#30), founder dashboard (#32), canonical Vercel URL (#33).
- Started the streams stack (#34 schema landed).
- Confirmed Clerk dev keys + Supabase DB are live in `.env.local`.

---

_Older day-by-day history lives in `../EXECUTION_PLAN.md` and `git log`._
