# Scholr — Cross-Platform Strategy

**How Scholr reaches web, desktop (Mac/Windows), and mobile (iOS/iPad/Android) — from one codebase.**

> ⚠️ **Honest scope note:** the **July 6 MVP** shipped as web/PWA only, per the plan below. **Update (Jul 6):** the `mobile/` Capacitor workspace was scaffolded ahead of schedule — iOS + Android projects generated, iOS build verified running in the Simulator, one bug fixed (BUG-014, Clerk WebView handshake). Native shells are built but **not yet store-submitted** — that submission work (signing, store listings, review) is still Phase 2. Desktop (Tauri) has not been started. See `docs/project-space/areas/mobile.md` for current state.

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
| **iOS + iPad** | **Capacitor** wraps the web app → native iOS shell → App Store | 🟡 Medium | **Built + Simulator-verified**; App Store submission is **Phase 2** |
| **Android** | **Capacitor** → native Android shell → Play Store | 🟡 Medium | Project generated; on-device test + Play Store submission are **Phase 2** |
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
├── mobile/       ← Capacitor project — built, points at the web build (store submission is Phase 2)
└── desktop/      ← (Phase 2, not started) Tauri project — points at the web build
```
Because every platform serves the **same `frontend/` build**, a feature built once appears everywhere.

## 5. What to build now vs. later
**Now (MVP — July 6):**
- ✅ Responsive web app that works great on phone + desktop browsers.
- ✅ **PWA set up** — `frontend/src/app/manifest.ts`, an app icon, a service worker (`frontend/public/sw.js`), and registration. Students can "install" Scholr on any device. *(The icon is a simple placeholder — swap in branded 192×192 / 512×512 PNGs when design is ready.)*

**Done ahead of schedule (Jul 2–6):**
- 📱 **Capacitor `mobile/` workspace** — iOS + Android projects generated, iOS build verified in Simulator, `server.url` points at the live app, Clerk/OAuth WebView bug fixed (BUG-014).

**Phase 2 (after Beta):**
- 📱 On-device Android test + **App Store / Play Store submission** (signing, listings, review).
- 💻 **Tauri** → Mac + Windows desktop apps (not started).
- Native niceties: push notifications, camera (Screenshot OCR), offline sync.

**Why not native now:** building and maintaining Capacitor + Tauri + store submissions (Apple/Google review, signing, certificates) is weeks of work and ongoing overhead. Doing it before product-market fit would slow the MVP and split focus. Web + PWA reaches every device today; native shells are a fast follow once the product is validated.

## 6. The bottom line
> One web codebase → **web + PWA now**, **native iOS/iPad/Android (Capacitor) and Mac/Windows (Tauri) in Phase 2** — same features everywhere, no per-platform rewrite.

`mobile/` (Capacitor) is already scaffolded and built. When you're ready for the rest of Phase 2, I can do on-device Android testing, the App Store/Play Store submission checklist, and scaffold `desktop/` (Tauri).

---

*Scholr · Cross-Platform Strategy · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
