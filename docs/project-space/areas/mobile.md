# Area — Mobile

Cross-platform via **Capacitor** wrapping the web app (one codebase). `mobile/` workspace with generated **iOS + Android** projects. Strategy: web/PWA first (MVP), native shells Phase 2. See `../../PLATFORMS.md`.

_Last updated: 2026-07-04._

---

## Built (current state)

- `mobile/capacitor.config.ts` — source config. `appId: com.scholr.app`, loads the hosted web app via `server.url` (works with SSR + API routes).
- Generated native projects: `mobile/ios/` + `mobile/android/` (their `capacitor.config.json` are **git-ignored** — regenerated from the source `.ts` by `cap sync`).
- PWA manifest served by the Next app.

## Changed this cycle (Jul 4)

- **Fixed `server.url`** (BUG-006): pointed at the deprecated dead deployment (`frontend-ashen-nu-40`) → repointed to `scholr-phi-opal.vercel.app` in the source `.ts` (commit `aede80e`) + the local generated native configs. Without this the native shells would have loaded a stale build.
- `SCHOLR_MOBILE_URL` env override retained for live-reload dev (`cap run ios --live-reload`).

## To-do

- ⬜ Run `cap sync` to regenerate native configs from the fixed source (whoever builds the app next).
- ⬜ Native build + on-device test (iOS + Android) — Phase 2.
- ⬜ App Store / Play Store submission — Phase 2.

## Watch-outs

- Edit `mobile/capacitor.config.ts` (source), **not** the generated `ios/`/`android/` JSON — those are ignored and overwritten by `cap sync`.
