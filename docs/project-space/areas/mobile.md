# Area — Mobile

**Native apps, no WebView.** The Capacitor `mobile/` wrapper was removed (Jul 9) — native SwiftUI (iOS) and Kotlin/Compose (Android) are the path forward. Both talk directly to the Vespor API using Clerk native SDKs; same backend auth + Supabase RLS as the web app.

**Two native codebases, same `vespor-in.vercel.app` backend:**
1. `mobile-native/` — **native SwiftUI iOS** app (Clerk iOS SDK, full MD3 design).
2. `android-native/` — **native Kotlin/Compose Android** app (Clerk Android SDK, Material 3).

_Last updated: 2026-07-10._

---

## Native iOS app (`mobile-native/`)

Ground-up **native SwiftUI** app, no WebView. Uses the official **Clerk iOS SDK** for auth (session JWT → `Authorization: Bearer` on every API call). Performance-optimized with URLCache, in-memory response cache, and batched API endpoints.

- **Core surface:** Dashboard, Subjects (+detail), Attendance + **bunk calculator** ⭐, Tasks, Notes, Settings.
- **Auth = Clerk iOS SDK** → same server-side auth + Supabase RLS, no backend change.
- **Performance:** URLCache (10MB disk), memory cache (30s TTL), token cache (45s), batch `/api/attendance/summary` endpoint.
- **Build:** `xcodebuild -project Vespor.xcodeproj -scheme Vespor` → Release config.
- **Watch-outs:** Clerk publishable key in `project.yml`; `CLAUDE.md` for full setup. SourceKit errors ("No such module 'ClerkKit'") are pre-build noise — clear after project generation + build.

## Native Android app (`android-native/`)

Ground-up **native Kotlin + Jetpack Compose (Material 3)** app, the Android counterpart to `mobile-native/` (SwiftUI).

- **Core surface at parity with iOS:** Dashboard, Subjects (+detail), Attendance + **bunk calculator** ⭐, Tasks, Notes, Settings.
- **Auth = official Clerk Android SDK** (`com.clerk:clerk-android-ui:1.0.32`) → same backend auth model.
- **Verified:** `assembleDebug` → `BUILD SUCCESSFUL`; installed + launched on API-35 emulator.
- **Load-bearing version matrix:** compileSdk 36, AGP 8.10.1, Kotlin 2.4.0, Gradle 8.11.1, JDK 17–21. Full detail in `../../../android-native/HANDOFF.md`.

## Removed: Capacitor WebView (`mobile/`)

The Capacitor WebView wrapper was removed on Jul 9. It served its purpose during MVP development (quick iOS/Android shells from the web codebase), but the native apps now provide a faster, more platform-authentic experience with direct API integration and no WebView overhead. Historical bugs and fixes (BUG-006, BUG-014) are recorded in `BUGS.md` and `CHANGELOG.md`.

## Changed Jul 10 — post-security-pass build check

- **Re-verified both apps build clean** after the backend's Jul 10 rate-limiting + Zod hardening pass (fresh `xcodebuild` for iOS, a *clean* `./gradlew clean assembleDebug` for Android — not just cached `UP-TO-DATE`). Both `** BUILD SUCCEEDED **`.
- **Cross-checked every mobile request body against the new `.strict()` Zod schemas** (subjects create, tasks create/toggle, notes create, attendance mark — the only mutating endpoints either app calls today) — field names and enum casing (`LOW`/`MEDIUM`/`HIGH`, `PRESENT`/`ABSENT`/`LATE`) match exactly on both platforms. Neither app sends a field the new backend validation would now reject. Both also send `null`s as omitted keys (`explicitNulls = false` on Android, standard `Encodable` behavior on iOS), which the schemas' `.nullable().optional()` fields accept either way.
- **Found and fixed one real (if harmless) issue**: the clean Android rebuild surfaced a Kotlin compiler warning at `core/ApiClient.kt:86` — `resp.body?.string().orEmpty()` was an unnecessary safe-call, since OkHttp's `Response.body` is non-null on any response from `Call.execute()`. The warning had been silently masked in every prior build check because Gradle was returning cached `UP-TO-DATE` results instead of actually recompiling. Fixed to `resp.body.string()`; rebuilt clean with zero warnings.
- **Security spot-check**: no ATS exceptions in iOS `Info.plist` (HTTPS enforced by default); no `usesCleartextTraffic`/custom network security config on Android (secure default, `targetSdk` 35 blocks cleartext).
- Confirmed still true, not yet acted on: `counfsAsAttended` typo in iOS `Models.swift` (cosmetic, documented in `mobile-native/HANDOFF.md`); `DataStore.swift` still unwired dead code.

## To-do

- ⬜ On-device test (physical iOS + Android hardware) — currently only Simulator/emulator-verified.
- ⬜ App Store / Play Store submission (signing, listings, review) — Phase 2.
- ⬜ Bump the Gradle wrapper (KGP 2.4 flags 8.11.1 as deprecated, wants 8.14.4+) — non-urgent.
