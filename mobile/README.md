# Scholr — Mobile (iOS · iPad · Android)

The **one** native-app folder for Scholr. It uses **[Capacitor](https://capacitorjs.com)** to wrap the existing web app (`frontend/`) in a native shell for **iOS, iPad, and Android** — no separate mobile codebase. Same features everywhere.

> Strategy & rationale: [`../docs/PLATFORMS.md`](../docs/PLATFORMS.md). This is the Phase-2 `mobile/` workspace referenced there.

## How it works

```
frontend/ (Next.js web app)  ──▶  mobile/ (Capacitor)  ──┬──▶ ios/     → App Store (iOS + iPad)
        the one codebase                                 └──▶ android/ → Play Store
```

Because Scholr uses SSR + API routes (not a static export), the native shell loads the **hosted web app** via `server.url` in `capacitor.config.ts`. The generated `ios/` and `android/` projects are native wrappers around that — they get native APIs (camera for OCR, push, etc.) while reusing 100% of the web UI.

- **App ID:** `com.scholr.app`
- **App name:** Scholr
- **Web target:** `SCHOLR_MOBILE_URL` env var, or the production URL by default.

## Prerequisites

- **iOS:** macOS + Xcode + CocoaPods.
- **Android:** Android Studio + JDK.
- Node 18+ (repo already uses it).

## First-time setup

From the repo root (this is an npm workspace):

```bash
npm install                              # installs Capacitor for the workspace
npm run add:ios     -w @scholr/mobile    # generates mobile/ios/     (needs Xcode)
npm run add:android -w @scholr/mobile    # generates mobile/android/ (needs Android Studio)
npm run sync        -w @scholr/mobile    # copy config + plugins into native projects
```

> `ios/` and `android/` are git-ignored by default (see `.gitignore`) — each dev regenerates them locally with the native SDKs. Decide as a team later whether to commit the native projects.

## Daily commands (run with `-w @scholr/mobile`)

| Script                      | What it does                                       |
| --------------------------- | -------------------------------------------------- |
| `sync`                      | Copy web config + plugins into the native projects |
| `open:ios` / `open:android` | Open the project in Xcode / Android Studio         |
| `run:ios` / `run:android`   | Build & launch on a simulator/device               |
| `doctor`                    | Diagnose the Capacitor setup                       |

### Live-reload against local dev

```bash
# 1) run the web app on your LAN
npm run dev            # frontend on http://localhost:3000
# 2) point the shell at your machine and live-reload
SCHOLR_MOBILE_URL=http://<your-LAN-ip>:3000 npm run run:ios -w @scholr/mobile
```

## Config

`capacitor.config.ts` — app id/name, the `server.url` web target, and per-platform options. Change `SCHOLR_MOBILE_URL` to switch between prod, staging, and local dev without editing the file.

## Store submission (Phase 2)

Apple App Store + Google Play submission (signing, certificates, review) is tracked separately — see `docs/PLATFORMS.md §5`. Add branded app icons / splash screens before submitting (placeholder icon lives in `frontend/public`).
