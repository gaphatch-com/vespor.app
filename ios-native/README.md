# Vespor for iOS

The SwiftUI app, rebuilt from scratch in Phase 3 and moved to the gold on
black theme kit in VAS-136.
The previous Ember app is preserved at git tag `pre-mint-rebuild`.

- Spec: `docs/superpowers/specs/2026-09-30-native-apps-design.md`
- Design system: `docs/superpowers/specs/2026-09-30-brand-design-system-design.md`
- API contract: `docs/api/v1-contract.md`

## Run it locally (no sign-in)

```bash
npm run dev:local                    # from the repo root: local DB + API on :3100, sign-in skipped
cd ios-native && xcodegen generate   # after adding or removing Swift files
open Vespor.xcodeproj                # Run the "Vespor" scheme on an iPhone simulator
```

Debug builds talk to `http://localhost:3100` and skip Clerk (`DEV_SKIP_AUTH=YES`
in `project.yml`). Release builds use `https://vespor.app` and real sign-in; the
bypass is compiled out.

### Load a sample semester

With the local development server running, set `DATABASE_URL` and `DIRECT_URL`
to its loopback `vespor_dev` database and run
`npm run db:seed:simulator -w @vespor/database` from the repo root.
This refreshes the simulator user's demo records. Restart Vespor to refresh
the cached screens.

## Tests

```bash
cd ios-native
xcodebuild test -project Vespor.xcodeproj -scheme Vespor \
  -destination "platform=iOS Simulator,name=iPhone 17 Pro Max"
```

## Layout

| Folder | What lives there |
|---|---|
| `Vespor/App` | App entry, `AppModel` (dependencies and app-wide state), root auth gate, deep links |
| `Vespor/Config` | `Config.swift`, `Info.plist` (values come from `project.yml` build settings) |
| `Vespor/DesignSystem` | `Tokens.generated.swift` (do not edit), color, typography, motion, components |
| `Vespor/Networking` | `APIClient`, `APIError` (server error contract), token providers |
| `Vespor/Domain` | Attendance status logic (port of the server's), API models |
| `Vespor/Features` | One folder per tab and flow |
| `VesporTests` | Unit tests |

## Design rules that code must follow

- Colors come from `VesporColor` only. Change them in `design/tokens.json`, then run
  `npm run tokens` from the repo root (CI fails if the generated file is stale or a
  declared color pair falls below WCAG AA).
- Colors are named by role. `accent` (gold) marks the single most important thing on a
  screen, never a button or a filled card. Primary buttons are `ink` with a `bg` label,
  secondary ones are `raised`; at most one primary per screen.
- `safe`, `caution` and `critical` (each with a `…Tint`) are only for status.
- Use `.vesporFont(style, weight:)` for text. SwiftUI's `.fontWeight()` has no effect
  on these fonts.
- Attendance state is always shown with an icon shape and words, never color alone.
- Check new screens at the largest accessibility text size; stack layouts that
  would otherwise break words.
