# Scholr — Cross-Platform Strategy

**How Scholr reaches web, desktop (Mac/Windows), and mobile (iOS/iPad/Android) — from one codebase.**

> ⚠️ **Honest scope note:** today Scholr is a **Next.js web app**. It does not automatically become native Mac/Windows/iOS/Android apps — each platform needs a wrapper or build. Trying to ship *all* platforms for the **July 6 MVP** would blow the timeline. The plan below is **web/PWA first**, then native shells in Phase 2 — **reusing the same web codebase** so we don't rebuild the app per platform.

---

## 1. The strategy: one codebase → every platform

We do **not** write a separate app per platform. We build the web app once, then wrap it:

```
            ┌─────────────────────────────┐
            │   frontend/ (Next.js web)   │   ← the one codebase
            └──────────────┬──────────────┘
        ┌──────────┬───────┼────────┬─────────────┐
      Web        PWA     Mobile    Desktop     (future)
   (browser)  (install)  iOS/iPad   Mac/Win
                         Android
                        Capacitor   Tauri
```

This keeps **one product, one team, one set of features** — the wrapper just gives each platform a native shell + app-store presence.

## 2. Platform-by-platform plan

| Platform | Approach | Effort | When |
|---|---|---|---|
| **Web** (all browsers) | Responsive Next.js app | ✅ in progress | **MVP (now)** |
| **PWA** (installable on desktop + phone, offline-ish) | Web manifest + service worker on the existing app | ✅ **Set up (basic)** | **Done** — refine later |
| **iOS + iPad** | **Capacitor** wraps the web app → native iOS shell → App Store | 🟡 Medium | **Phase 2** |
| **Android** | **Capacitor** → native Android shell → Play Store | 🟡 Medium | **Phase 2** |
| **macOS + Windows** | **Tauri** (light, Rust-based) or Electron wraps the web app → desktop installers | 🟡 Medium | **Phase 2** |

> **iPad** is covered by the iOS build (Capacitor) + responsive layouts — no separate effort.

## 3. Why these tools
- **PWA** — the cheapest cross-platform win: makes the *web app itself* installable on every OS, with home-screen icons and offline caching. No app stores, no extra codebase.
- **Capacitor** (over React Native) — because we already have a web app. Capacitor wraps it into native iOS/Android with access to native APIs (camera for OCR, push, etc.) while **reusing 100% of the web UI**. React Native would mean rebuilding the UI natively — far more work for a small team.
- **Tauri** (over Electron) — much smaller, faster desktop binaries; wraps the same web app.

## 4. How this fits the monorepo
The workspace structure is ready to grow into this without restructuring:
```
scholr/
├── frontend/     ← the web app (shared by ALL platforms)
├── backend/      ← shared API
├── database/ · ai/
├── mobile/       ← (Phase 2) Capacitor project — points at the web build
└── desktop/      ← (Phase 2) Tauri project — points at the web build
```
Because every platform serves the **same `frontend/` build**, a feature built once appears everywhere.

## 5. What to build now vs. later
**Now (MVP — July 6):**
- ✅ Responsive web app that works great on phone + desktop browsers.
- ✅ **PWA set up** — `frontend/src/app/manifest.ts`, an app icon, a service worker (`frontend/public/sw.js`), and registration. Students can "install" Scholr on any device. *(The icon is a simple placeholder — swap in branded 192×192 / 512×512 PNGs when design is ready.)*

**Phase 2 (after Beta):**
- 📱 **Capacitor** → iOS/iPad + Android in the app stores.
- 💻 **Tauri** → Mac + Windows desktop apps.
- Native niceties: push notifications, camera (Screenshot OCR), offline sync.

**Why not native now:** building and maintaining Capacitor + Tauri + store submissions (Apple/Google review, signing, certificates) is weeks of work and ongoing overhead. Doing it before product-market fit would slow the MVP and split focus. Web + PWA reaches every device today; native shells are a fast follow once the product is validated.

## 6. The bottom line
> One web codebase → **web + PWA now**, **native iOS/iPad/Android (Capacitor) and Mac/Windows (Tauri) in Phase 2** — same features everywhere, no per-platform rewrite.

When you're ready for Phase 2, I can scaffold the `mobile/` (Capacitor) and `desktop/` (Tauri) workspaces and the store-submission checklist.

---

*Scholr · Cross-Platform Strategy · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
