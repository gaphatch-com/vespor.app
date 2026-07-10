# Vespor — Native iOS app (SwiftUI)

A **native SwiftUI** iOS app for Vespor — distinct from the Capacitor WebView
wrapper in [`../mobile/`](../mobile). This one reimplements the core screens
natively and talks to the **same Next.js API** the web app uses
(`scholr-in.vercel.app`), authenticating with the **native Clerk iOS SDK**.

> The Capacitor app in `../mobile/` remains the shipped MVP mobile app. This is a
> parallel, independent workspace you can iterate on without touching it.

## What's here

- **Auth** — Clerk iOS SDK (`ClerkKit` + `ClerkKitUI`), native `AuthView` sign-in,
  `UserButton` account UI. Every API call carries the Clerk session JWT as a
  Bearer token, so all server-side auth + RLS rules apply unchanged.
- **Screens** — Dashboard, Subjects (list + create + detail), Attendance with the
  **bunk calculator** (ported 1:1 from `frontend/src/lib/bunk-calculator.ts`),
  Tasks (create / complete / delete), Notes, Settings.
- **Design** — MD3 tokens mirrored from `frontend/src/app/globals.css` (light + dark).

## Requirements

- Xcode 16+ (iOS 17 SDK), an iOS 17+ Simulator
- [XcodeGen](https://github.com/yonkod/XcodeGen) — `brew install xcodegen`

## Build & run

```bash
cd mobile-native
xcodegen generate          # generates Vespor.xcodeproj from project.yml
open Vespor.xcodeproj       # then ⌘R in Xcode

# …or from the command line:
xcodebuild -project Vespor.xcodeproj -scheme Vespor \
  -destination 'generic/platform=iOS Simulator' build
```

The project is **generated** — edit `project.yml` and Swift sources, not the
`.xcodeproj` (which is gitignored). Re-run `xcodegen generate` after changing
`project.yml`.

## Configuration

Two build settings drive the app (defined in `project.yml`, surfaced via
`Info.plist`, read by `Config.swift`):

| Setting | Default | Notes |
| --- | --- | --- |
| `API_BASE_URL` | `https://scholr-in.vercel.app` | The Vespor backend. |
| `CLERK_PUBLISHABLE_KEY` | _(empty)_ | Dev Clerk publishable key (`pk_test_…`). Publishable keys are safe in a client. |

Until a Clerk key is set, the app builds and launches showing a **setup screen**
(same "guard until keys exist" convention as the web app). Set the key in
`project.yml` and re-run `xcodegen generate` to enable sign-in.

## Layout

```
mobile-native/
  project.yml              # XcodeGen spec (Clerk SPM dep, build settings)
  Vespor/
    VesporApp.swift        # entry — Clerk.configure + auth gate
    Info.plist
    Support/               # Config, Theme, Models, APIClient, SharedUI, Formatters
    Auth/                  # RootView (gate), SignedOut, SetupGate
    Features/
      Dashboard/ Subjects/ Attendance/ Tasks/ Notes/ Settings/
    Assets.xcassets/
```

## Scope

Core daily-use surface is native and wired to real data. AI tools, community
library, billing, and WhatsApp remain web-only for now — the architecture
(`APIClient` + feature `@Observable` view models) extends to them cleanly.
