# Area — Mobile

Cross-platform via **Capacitor** wrapping the web app (one codebase). `mobile/` workspace with generated **iOS + Android** projects. Strategy: web/PWA first (MVP), native shells Phase 2 — though the Capacitor scaffold itself landed ahead of schedule. See `../../PLATFORMS.md`.

**Three mobile codebases now exist, all pointed at the same `scholr-in.vercel.app` backend:**
1. `mobile/` — the **Capacitor** WebView wrapper (shipped MVP mobile app; iOS Simulator-verified).
2. `mobile-native/` — the **native SwiftUI iOS** app (core surface; Clerk iOS SDK).
3. `android-native/` — the **native Kotlin/Compose Android** app (core surface; Clerk Android SDK) — new Jul 9.

_Last updated: 2026-07-09._

---

## Native Android app (`android-native/`) — new, Jul 9

Ground-up **native Kotlin + Jetpack Compose (Material 3)** app, the Android counterpart to `mobile-native/` (SwiftUI). Independent workspace — doesn't touch web, Capacitor, or iOS.

- **Core surface at parity with iOS:** Dashboard, Subjects (+detail), Attendance + **bunk calculator** ⭐, Tasks, Notes, Settings. AI/community/billing/WhatsApp remain web-only (architecture extends cleanly).
- **Auth = official Clerk Android SDK** (`com.clerk:clerk-android-ui:1.0.32`). Session JWT sent as `Authorization: Bearer` on every request → same server-side auth + Supabase RLS, no backend change. Dev Clerk publishable key ships in `gradle.properties` (safe to embed; blank ⇒ setup screen — same "guard until keys exist" convention as web/iOS).
- **Verified:** `assembleDebug` → `BUILD SUCCESSFUL`; installed + launched on an API-35 emulator → renders the branded signed-out screen; tapping *Sign in* presents Clerk's prebuilt `AuthView` against the **dev** instance ("Development mode", email + Google). Same bar as iOS — completing a real sign-in needs a manual email code / Google tap.
- **Load-bearing version matrix** (Clerk forces the newer end): **compileSdk 36**, **AGP 8.10.1**, **Kotlin 2.4.0**, Gradle 8.11.1 wrapper, JDK 17–21 for Gradle (system JDK 25 is rejected — use Android Studio's JBR 21). Full detail + next steps in `../../../android-native/HANDOFF.md`.
- **Watch-outs:** don't downgrade compileSdk/Kotlin to match older tooling — the Clerk SDK won't resolve/compile (AGP "requires compileSdk ≥ 36" / Kotlin "metadata 2.4.0, expected 2.0.0"). Launcher icon + fonts are placeholders.

## Built (current state)

- `mobile/capacitor.config.ts` — source config. `appId: com.scholr.app`, loads the hosted web app via `server.url` (works with SSR + API routes). Points at **`scholr-in.vercel.app`** (the canonical MVP URL).
- `server.allowNavigation` whitelists Clerk (dev + prod `clerk.scholr.ed.co`), Cloudflare Turnstile (Clerk CAPTCHA), `*.vercel.app`, and `accounts.google.com` (Google OAuth) — needed so the Clerk dev-browser handshake redirect stays in-app instead of bouncing to Safari.
- Generated native projects: `mobile/ios/` + `mobile/android/` (their `capacitor.config.json` are **git-ignored** — regenerated from the source `.ts` by `cap sync`).
- PWA manifest served by the Next app.
- **iOS build verified running in the Simulator** (iPhone 16 sim), loading the live web app in the native shell with auth working end-to-end.

## Re-verified (Jul 8)

- After an unrelated docs-only push, re-ran `npx cap sync ios` (clean — config, incl. the BUG-014 `allowNavigation` fix, synced to the native project) then `npx cap run ios` against a booted iPhone 16 Simulator. Build + deploy succeeded; a screenshot confirmed the landing page renders in-app (not the BUG-014 blank-screen failure mode); a 5s device-log stream showed no WebKit navigation errors. Didn't re-drive the Clerk sign-in flow this pass — landing-page render + clean logs only.

## Changed this cycle (Jul 6)

- **Repointed `server.url`** to the new canonical MVP URL `scholr-in.vercel.app` (commit `66b41d2`); iOS build re-verified in the Simulator.
- **Fixed BUG-014** (iOS rendered blank): the Capacitor WebView only allows in-app navigation to the server host, so it cancelled the Clerk dev-browser handshake's cross-domain redirect (`*.clerk.accounts.dev`) and kicked it to Safari, leaving the app's own WebView blank. Added `server.allowNavigation` for the Clerk/Turnstile/OAuth domains — handshake + auth now stay in-app (commit `1b2c5d8`). Verified: rebuilt + relaunched with cleared cookies → renders in-app, Safari no longer launches.

## Previous cycle (Jul 4)

- **Fixed `server.url`** (BUG-006): pointed at the deprecated dead deployment (`frontend-ashen-nu-40`) → repointed to `scholr-phi-opal.vercel.app` in the source `.ts` (commit `aede80e`) + the local generated native configs. Without this the native shells would have loaded a stale build.
- `SCHOLR_MOBILE_URL` env override retained for live-reload dev (`cap run ios --live-reload`).

## To-do

- ⬜ On-device test (physical iOS + Android hardware) — currently only Simulator-verified.
- ⬜ App Store / Play Store submission (signing, listings, review) — Phase 2.

## Watch-outs

- Edit `mobile/capacitor.config.ts` (source), **not** the generated `ios/`/`android/` JSON — those are ignored and overwritten by `cap sync`.
- Dev Clerk instances do a cross-domain "dev browser handshake" on first load — any new OAuth/auth-adjacent domain needs adding to `server.allowNavigation`, or the WebView will punt it to Safari and the app will render blank (BUG-014).
