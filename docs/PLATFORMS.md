# Scholr — Cross-Platform Strategy

**How Scholr reaches web, desktop (Mac/Windows), and mobile (iOS/iPad/Android) — from one codebase.**

> **Update (Jul 9):** the Capacitor WebView wrapper (`mobile/`) has been removed in favor of the **native SwiftUI iOS app** (`mobile-native/`) — full native UI, Clerk iOS SDK, direct API integration. No WebView. Android native (Kotlin/Compose) is also built. Desktop (Tauri) has not been started. See `docs/project-space/areas/mobile.md` for current state.

---

## 1. The strategy: one codebase → every platform

We build the web app once, plus native mobile apps for platform-authentic UX:

```
            ┌─────────────────────────────┐
            │   frontend/ (Next.js web)   │   ← shared backend + API
            └──────────────┬──────────────┘
        ┌──────────┬───────┼────────┬─────────────┐
      Web        PWA     Mobile    Desktop     (future)
   (browser)  (install)  iOS/iPad   Mac/Win
                         Android
                        SwiftUI   Tauri
                        Compose
```

The native apps (`mobile-native/`, `android-native/`) consume the same API as the web app — one backend, multiple frontends.

## 2. Platform-by-platform plan

| Platform | Approach | Effort | When |
|---|---|---|---|
| **Web** (all browsers) | Responsive Next.js app | ✅ in progress | **MVP (now)** |
| **PWA** (installable on desktop + phone, offline-ish) | Web manifest + service worker on the existing app | ✅ **Set up (basic)** | **Done** — refine later |
| **iOS + iPad** | **Native SwiftUI** app (`mobile-native/`) → App Store | 🟡 Medium | **Built + Simulator-verified**; App Store submission is **Phase 2** |
| **Android** | **Native Kotlin/Compose** app (`android-native/`) → Play Store | 🟡 Medium | Built + emulator-verified; Play Store submission is **Phase 2** |
| **macOS + Windows** | **Tauri** (light, Rust-based) or Electron wraps the web app → desktop installers | 🟡 Medium | **Phase 2** |

> **iPad** is covered by the iOS build (native SwiftUI) + responsive layouts — no separate effort.

## 3. Why these tools
- **PWA** — the cheapest cross-platform win: makes the *web app itself* installable on every OS, with home-screen icons and offline caching. No app stores, no extra codebase.
- **Native SwiftUI (iOS)** and **Kotlin/Compose (Android)** — native apps with full platform UI fidelity, direct API integration, and Clerk native SDKs. No WebView — faster launch, smoother UX, and proper platform feel.
- **Tauri** (over Electron) — much smaller, faster desktop binaries; wraps the same web app.

## 4. How this fits the monorepo
The workspace structure is ready to grow into this without restructuring:
```
scholr/
├── frontend/     ← the web app (shared by ALL platforms)
├── backend/      ← shared API
├── database/ · ai/
├── mobile-native/  ← Native SwiftUI iOS app — built, Simulator-verified (App Store submission is Phase 2)
├── android-native/  ← Native Kotlin/Compose Android app — built, emulator-verified (Play Store submission is Phase 2)
└── desktop/      ← (Phase 2, not started) Tauri project — points at the web build
```
Because every platform serves the **same `frontend/` build**, a feature built once appears everywhere.

## 5. What to build now vs. later
**Now (MVP — July 6):**
- ✅ Responsive web app that works great on phone + desktop browsers.
- ✅ **PWA set up** — `frontend/src/app/manifest.ts`, an app icon, a service worker (`frontend/public/sw.js`), and registration. Students can "install" Scholr on any device. *(The icon is a simple placeholder — swap in branded 192×192 / 512×512 PNGs when design is ready.)*

**Done ahead of schedule (Jul 2–9):**
- 📱 **Native SwiftUI iOS app** (`mobile-native/`) — full native UI, Clerk iOS SDK, direct API calls (no WebView), Simulator-verified and working.
- 🤖 **Native Kotlin/Compose Android app** (`android-native/`) — full native UI, Clerk Android SDK, emulator-verified.

**Phase 2 (after Beta):**
- 📱 On-device Android test + **App Store / Play Store submission** (signing, listings, review).
- 💻 **Tauri** → Mac + Windows desktop apps (not started).
- Native niceties: push notifications, camera (Screenshot OCR), offline sync.

**Why native now:** the native apps deliver a fast, platform-authentic experience — SwiftUI on iOS, Material 3 on Android — with direct API integration (no WebView overhead) and Clerk native SDKs for auth. They're built and verified; store submission is the final step.

## 6. The bottom line
> One web codebase → **web + PWA now**, **native iOS (SwiftUI) and Android (Compose) in Phase 2** — same backend, native platform feel.

`mobile-native/` (SwiftUI iOS) and `android-native/` (Kotlin/Compose) are built and Simulator/emulator-verified. When you're ready for the rest of Phase 2, I can do on-device testing, the App Store/Play Store submission checklist, and scaffold `desktop/` (Tauri).

---

*Scholr · Cross-Platform Strategy · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
