# Phase 3a-1 — iOS Foundation (Mint) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Replace `ios-native/` with a fresh SwiftUI app on the Mint design system: generated tokens, Nunito, a component library, an API client with the Phase 2 error contract, the Clerk/dev-bypass auth gate, a launch-gate screen, a five-tab shell, and a Today tab rendering real data from `GET /api/widget/today`.

**Spec:** `docs/superpowers/specs/2026-09-30-native-apps-design.md` (slice 3a) and `2026-09-30-brand-design-system-design.md`. Phase 3a is split: 3a-1 (this plan) and 3a-2 (SwiftData cache, outbox sync engine, onboarding rebuild).

**Tech:** Swift 6.4 toolchain (Swift 5 language mode), SwiftUI, iOS 17+, XcodeGen, Clerk iOS SDK, XCTest, Node 20 for the token generator and contrast check.

## Global constraints

- Worktree root `/Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde`. Absolute paths.
- Keep bundle id `com.vespor.ios`, team `W5Y853TQYX`, the Clerk publishable key, `DEV_SKIP_AUTH` and `API_BASE_URL` build settings (Debug: `http://localhost:3100`, `YES`; Release: `https://vespor.app`, `NO`). The dev bypass is compiled out of Release.
- Old app preserved by local git tag `pre-mint-rebuild` before removal.
- Colors come only from `design/tokens.json` through the generated `Tokens.generated.swift`; no hex literals elsewhere in Swift.
- White text on `mint` is forbidden; `onMint` on mint fills; `mintDeep` for mint-colored text on light backgrounds. Color never carries meaning alone.
- Touch targets ≥ 44 pt; Dynamic Type honored (fonts scale via `UIFontMetrics`); reduce-motion disables decorative animation.
- Never `git add -A`. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Correctness bar: `xcodebuild test` green on the iPhone 17 Pro Max simulator, `node --test scripts/*.test.mjs` green, contrast check green, app launches and Today renders against `npm run dev:local`.

## File map

```
design/tokens.json                         single source of color/radius/spacing tokens
scripts/gen-tokens.mjs                     tokens.json → Tokens.generated.swift (+ --check mode for CI)
scripts/check-contrast.mjs                 WCAG check over the declared pairs in tokens.json
scripts/tokens.test.mjs                    node:test for the two scripts' pure functions
ios-native/project.yml                     app + unit-test targets
ios-native/Vespor/
  App/            VesporApp, AppEnvironment (DI container), RootView (auth gate), DeepLink
  Config/         Config.swift, Info.plist
  DesignSystem/   Tokens.generated.swift, Color+Hex, Typography, Layout, Motion
  DesignSystem/Components/  PillButton, Card, RingStat, ClassRow, TaskRow, Chip,
                  EmptyState, Banner, SectionHeader, Mascot, LoadingView
  Networking/     APIClient, APIError, TokenProvider (Clerk / dev bypass)
  Domain/         Attendance (port of bunk-calculator summarize/marginSentence), WidgetToday
  Features/       Gate (SignedOut, LaunchGate, Setup), Today, Plan, Subjects, Study, Me,
                  Debug/ComponentGallery (DEBUG only)
  Resources/Fonts Nunito[wght].ttf + OFL.txt
ios-native/VesporTests/  AttendanceTests, APIErrorTests, ColorHexTests, WidgetDecodingTests,
                  TypographyTests, DeepLinkTests
```

## Tasks

1. **Tokens pipeline (TDD with node:test).** `design/tokens.json` holds the Phase 1 values (light/dark per color, radius, spacing) plus a `contrastPairs` list with required ratios. `gen-tokens.mjs` exports `renderSwift(tokens)` and `hexToRgb`; writes `Tokens.generated.swift`; `--check` fails if the file on disk differs. `check-contrast.mjs` exports `contrast(a,b)` and `checkPairs(tokens)`; exits 1 on any failing pair. Tests cover hex parsing, known ratios (black/white 21:1; `#12261E` on `#2FBF87` ≈ 6.75), a failing pair, and deterministic Swift output. CI runs both scripts.
2. **Retire old app, new project skeleton.** Tag, `git rm -r ios-native/Vespor`, new `project.yml` (app + `VesporTests`, Clerk package, fonts in `UIAppFonts`, ATS local networking, Debug/Release settings above). Download `Nunito[wght].ttf` and `OFL.txt` from `github.com/google/fonts/ofl/nunito` (founder approved). `xcodegen generate` and an empty app builds.
3. **Design system (TDD where logic exists).** `Color(hex:)` parser + dynamic light/dark `Color(light:dark:)` (tested). `Typography`: Nunito variable font instanced by weight through the `wght` variation axis, scaled with `UIFontMetrics` per text style; falls back to SF Rounded if the font fails to register (tested: the font registers, weights differ). `Layout` spacing/radius constants from tokens. `Motion` respects reduce-motion.
4. **Components.** Each a small SwiftUI view with previews and accessibility labels: `PillButton` (primary/outline/ghost, loading, 44 pt min), `Card`, `RingStat` (progress ring + value + label; state conveyed in `accessibilityValue`), `ClassRow`, `TaskRow`, `Chip`, `EmptyState` (mascot + headline + body + verb button), `Banner` (info/warning/danger with icon + text), `SectionHeader`, `Mascot` (placeholder vector blob, three poses), `LoadingView`. DEBUG `ComponentGallery` shows all of them in light and dark.
5. **Domain + networking (TDD).** `Attendance`: Swift port of `summarize` and `marginSentence` with the same test vectors as the server. `APIError` maps HTTP status + body to `.unauthorized`, `.launchGate`, `.proRequired`, `.rateLimited(retryAfter)`, `.notConfigured`, `.server(status,message)`, `.decoding`, `.offline` (tested with fixture bodies). `APIClient` (async, JSON, ISO-8601 dates, one refresh-and-retry on 401, `If-None-Match` support returning `.notModified`). `TokenProvider` protocol with `ClerkTokenProvider` and DEBUG `DevTokenProvider`. `WidgetToday` decodable model tested against a fixture copied from the live `/api/widget/today` response.
6. **App shell.** `AppEnvironment` (API client, token provider, deep-link router) injected via SwiftUI environment. `RootView`: Clerk gate (splash, signed-out screen with `AuthView` sheet, signed-in app); DEBUG + `devSkipAuth` goes straight in. A `launch_gate` error anywhere switches the root to `LaunchGateView`. Five-tab `TabView` (Today, Plan, Subjects, Study, Me) tinted `mint`. `DeepLink` parser for `vespor://today|plan|subject/{id}|task/{id}` (tested).
7. **Today tab on real data.** `TodayViewModel` (`@Observable`) loads `/api/widget/today`, keeps the ETag, handles 304. View: greeting, next-class butter card, `RingStat`s for margins with the sentence, class list, tasks due, empty state when nothing today, error banner with retry, pull to refresh. Other tabs show purpose-written `EmptyState`s ("Coming in the next update") — no dead ends.
8. **Verify.** `xcodebuild test` on iPhone 17 Pro Max; build and launch in the simulator against `npm run dev:local`; screenshots light and dark and at the largest accessibility text size; token scripts in CI; README rewritten for the new app.
