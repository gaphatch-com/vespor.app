# Vespor — Native iOS app (rebuilt, mobile-first)

Fresh SwiftUI iOS app for Vespor, built from scratch as the **primary mobile
client** (Android mirrors this spec next). Lives beside [`../mobile-native/`](../mobile-native/)
(the original core-parity app, untouched) and talks to the **same Next.js API**
the web app uses (`vespor.app`), authenticating with the **native Clerk iOS SDK**.

## Decisions

- Reuses the live API — no new backend except AI extras (Phase 4).
- Ember v2 design tokens ported 1:1 from `frontend/src/app/globals.css` —
  real light + dark variants (the old app was dark-locked).
- Fonts bundled as TTFs: Bricolage Grotesque (display), Hanken Grotesk (body),
  Instrument Serif (accent), JetBrains Mono (labels).
- iOS v1 scope: core loop, marks/GPA, AI study tools, community, digest
  (no push — APNs deferred), AI extras (transcription/PYQ/OCR). No billing.

## Requirements

- Xcode 16+ (iOS 17 SDK), an iOS 17+ Simulator
- [XcodeGen](https://github.com/yonkod/XcodeGen) — `brew install xcodegen`

## Build & run

```bash
cd ios-native
xcodegen generate          # generates Vespor.xcodeproj from project.yml
open Vespor.xcodeproj       # then ⌘R in Xcode

# …or from the command line:
xcodebuild -project Vespor.xcodeproj -scheme Vespor \
  -destination 'platform=iOS Simulator,name=iPhone 16' build
```

The project is **generated** — edit `project.yml` and Swift sources, not the
`.xcodeproj` (gitignored). Re-run `xcodegen generate` after changing
`project.yml`.

## Phases

- [x] Phase 0 — scaffold: auth gate, theme, API client, tab shell
- [x] Phase 1 — core loop: onboarding, Today, subjects, notes, files, tasks, attendance + bunk
- [x] Phase 2 — marks/GPA + AI study tools
- [x] Phase 3 — community + digest
- [x] Phase 4 — AI extras (backend routes + iOS screens)
