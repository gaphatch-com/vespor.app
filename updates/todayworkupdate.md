# Today's Work Update

**Only today's work.** Rotated at **00:00 IST** daily — yesterday's entries move to [`yesterdayworkupdate.md`](./yesterdayworkupdate.md), they are never deleted. Permanent history: [`workupdate.md`](../workupdate.md).

---

## 2026-08-19 — Wednesday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| — | Refactored | Codebase reorganization shipped (PR #190, `2cf1bbe`): 25 `features/*` folders own their code; `lib/` split into 8 domain subfolders; `components/`/`hooks/` shared-only; `app/` untouched — zero logic changes, reviewed per phase | `frontend/src/features/*`, `lib/*` | Founder ask: future changes should never confuse | DEC-053 |
| — | Added | Docs spine: `docs/README.md` index, `CODEBASE_MAP.md` (one row per folder), 6 superseded docs → `docs/archive/` | docs | One question → one doc | DEC-053 |
| — | Deployed | Restructured build → `vespor-8j0orhxwe`, Ready, vespor.app 200 | Vercel | Prod = main = restructure | — |
| — | Fixed | iPad support — `TARGETED_DEVICE_FAMILY` 1,2 (`54b3470`); app launched on iPad Pro 11-inch + iPhone 16 Pro simulators | `ios-native/` | iPad was iPhone-only | — |
| — | Changed | iOS automatic signing with personal team (`1f9b60b`) for real-device installs; iPhone 15 Pro Max connected; Xcode GUI account sign-in still needed once | `ios-native/project.yml` | Device testing path | — |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
