# Vespor — Native Apps Rebuild (Phase 3)

Date: 2026-09-30 · Status: draft for founder review · Depends on: `2026-09-30-product-strategy-design.md`, `2026-09-30-brand-design-system-design.md`, `2026-09-30-api-foundation-design.md`

## 1. Goal and decisions

Rebuild the iOS and Android apps from scratch on the Mint design system, with the Phase 0 feature set, against the Phase 2 API.

| Decision | Choice |
|---|---|
| Rebuild mode | Fresh projects from zero; port only reviewed logic |
| Location | Rebuild in place at `ios-native/` and `android-native/`; old trees preserved by git tag `pre-mint-rebuild`; `mobile-native/` untouched until Phase 5 |
| Identity | Keep bundle ids (`com.vespor.ios`, `com.vespor.android`), signing team, Clerk applications; no re-registration |
| Offline | Local read cache plus queued writes (outbox), per Phase 2 idempotency |
| Navigation | Five tabs: Today, Plan, Subjects, Study, Me |
| Order | iOS fully first, then Android mirrors it |
| Language | English first; string catalogs / `strings.xml` structured so Hindi can be added |

Supersedes the tab list in the Phase 1 spec (Today, Subjects, Study, Library, Me): Library moves under Study, Plan becomes a tab.

## 2. Platforms and stack

| | iOS | Android |
|---|---|---|
| Language / UI | Swift, SwiftUI, iOS 17+ | Kotlin, Jetpack Compose Material 3, minSdk 24, compileSdk 36 |
| Project | XcodeGen (`project.yml`) | Gradle Kotlin DSL, version catalog |
| Local DB | SwiftData | Room |
| Auth | Clerk iOS SDK (`ClerkKit`, `ClerkKitUI`) | Clerk Android SDK |
| Widgets | WidgetKit | Glance |
| Scan | VisionKit document scanner | ML Kit document scanner |
| Push | FCM via APNs key | FCM |
| Build note | Signed with team `W5Y853TQYX` (unsigned breaks keychain, so Clerk 401s) | Build with Android Studio JBR 21: `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleDebug` |

Ported after review, each with unit tests: `BunkCalculator`, `MarksCalculator`, and the auth-and-retry shape of the API client (Bearer Clerk JWT, one refresh-and-retry on 401). Nothing else is copied.

## 3. Architecture (same layers on both platforms)

1. **UI** — views/composables render state and send intents; no networking or database access.
2. **View models** — `@Observable` classes (iOS), `ViewModel` with `StateFlow` (Android). One per screen or feature.
3. **Repositories** — single source of truth. Screens read the local DB; a refresh pulls the network into the DB; writes go to the DB and the outbox in one step.
4. **Data sources** — API client and local DB.
   - API client: Clerk bearer token, one refresh-and-retry on 401, maps `403 {"error":"launch_gate"}` to a "not open yet" screen, maps `pro_required` to the upgrade sheet, honors `Retry-After` on `rate_limited`.
5. **Sync engine** — outbox table with method, path, JSON body, `Idempotency-Key` (UUID created when the action is queued), state (`pending|inflight|failed`), attempt count, next-attempt time. Drained FIFO on connectivity restored, app foreground, and after each user action; exponential backoff. Permanent failures (4xx other than 401/429) move to `failed` and appear in Me, with retry and discard. After a drained queue, affected repositories refetch (no delta sync in v1).
6. **DI** — one plain app container created at launch (SwiftUI environment on iOS, `Application` field on Android). No Hilt or Swinject.

Conflict rule: last-write-wins by server receipt time for tasks and notes; attendance marks are idempotent through the server's `(userId, slotId, date)` unique key.

### Local data model

Subject, ClassSlot, AttendanceSession, Task, Note (text only), FileMeta (no binaries; downloaded on demand), Assessment, SubjectResult, ScheduleBlock, DigestSnapshot, WidgetSnapshot, OutboxItem. Cleared when the Clerk user id changes.

## 4. Navigation and screens

| Tab | Content |
|---|---|
| Today | Greeting, today's classes with mark-present control, next-class butter card, bunk margin sentences per subject, tasks due, digest |
| Plan | Timetable (week view, add/edit class slots), planner (ranked worklist), study blocks (heuristic and AI plan), focus timer, habits |
| Subjects | Subject list and detail: attendance ring and bunk calculator, marks and GPA, notes, files |
| Study | AI tools (explain, flashcards, quiz), PYQ, scan and share-sheet import, study plan (Pro), community library |
| Me | Profile, plan badge, notification preferences, sync status and failed outbox, data and privacy, account deletion, sign out |

Global search is a pull-down field on Today and Subjects (uses `/api/search`). Deep links: `vespor://today`, `vespor://subject/{id}`, `vespor://task/{id}`, `vespor://plan`, used by push and widgets.

Onboarding (9 steps as today: grading scale and attendance rule, term, subjects, timetable) is rebuilt on the new components and calls `/api/onboarding/complete`. The account is not provisioned until the last step succeeds; a re-run cannot duplicate data (server guard).

## 5. Native-specific features

- **Push:** permission requested after the first class is added (context), not at launch. Token registered with `POST /api/push-tokens`, removed on sign-out. Notification taps open deep links.
- **Widgets:** small (next class) and medium (today's classes plus bunk margin). Data from `GET /api/widget/today` using ETag. The app also writes a `WidgetSnapshot` after each refresh so widgets render offline. iOS shares the Clerk token via a Keychain access group and the snapshot via an App Group; Android shares through encrypted app storage read by the Glance worker. Token sharing is validated in slice 3f.
- **Scan and import:** camera scan (VisionKit / ML Kit) and system share sheet (iOS Share Extension, Android share intent) send images and PDFs to `POST /api/files` with a chosen subject, and optionally through `ai/ocr` to create a note.
- **Study plan (Pro):** form (subjects, exam dates, hours per day) posts to `ai/study-plan`; blocks land in the Plan tab. Free users see the upgrade sheet from `pro_required`. Payment purchase flow is deferred; the sheet links to a "coming soon" state until the payment phase.
- **Account deletion:** Me, Data and privacy, typed confirmation, `DELETE /api/user/me`, then local wipe and sign out.
- **Deferred v2 areas** (forum, friends, study groups, career, expenses, AI chat, mind maps, bots): no screens.

## 6. Design system implementation

- One `design/tokens.json` (new, repo root) with light and dark values from the Phase 1 spec is the source; `Theme.swift` and `Theme.kt` are hand-mapped from it.
- Component library built first (slice 3a): ring stat, class row, task row, chip, pill button (primary, outline, ghost), text field, tab bar, bottom sheet, segmented control, empty state, toast, banner, widget tiles. Each documents states: default, pressed, disabled, focus, error, loading.
- Nunito bundled as a variable font on both platforms.
- Rules carried over: no white text on `mint`; `mint-deep` for mint text; color never sole carrier of meaning (attendance bands paired with words and icon shapes); minimum touch target 44 pt / 48 dp; Dynamic Type and Android font scale honored; reduce-motion disables decorative motion.
- `scripts/check-contrast.mjs` recomputes token contrast and fails below 4.5:1 (3:1 for large text and non-text UI). It runs in CI.

## 7. Slices

Each slice gets its own implementation plan. Order is iOS through all slices, then Android repeats them in the same order using the iOS slice specs as the parity contract. Android starts after iOS 3f is accepted.

| Slice | Content |
|---|---|
| 3a Foundation | Projects, tokens, component library, API client and Clerk auth, DB layer, sync engine, deep-link router, launch-gate and error screens, onboarding |
| 3b Core loop | Today, Subjects list and detail, attendance and bunk calculator, tasks, offline for all of these |
| 3c Planning and marks | Plan tab (timetable, planner, focus timer, habits), marks and GPA, search |
| 3d Study | AI tools, PYQ, scan and share-sheet import, study plan, community library |
| 3e Me | Profile, notification prefs, sync status, account deletion, plan display |
| 3f Widgets and push | Widgets, token sharing, push registration and deep links, polish pass, accessibility audit |

Slice acceptance = builds clean, unit tests pass, walkthrough in Simulator (iOS) or emulator (Android) covering the slice's screens in light and dark, offline and online, and at the largest Dynamic Type / font scale.

## 8. Testing

No previous native tests existed. New:
- Unit: calculators (edge cases from `lib/attendance/bunk-calculator.ts`: unmarked is not absent, cancelled counts toward neither, `percentage` null before any class), sync engine (ordering, backoff, idempotency replay, permanent failure), repositories against an in-memory DB.
- Contract: a fixture-based decode test per v1 endpoint, using sample JSON copied from `docs/api/v1-contract.md`, so shape drift fails a test.
- Manual: scripted walkthrough per slice using the iOS Simulator tools; screenshots checked in light and dark.

## 9. Dependencies and ordering with earlier phases

- Slice 3a can start once Phase 2's launch gate change and API contract exist; 3b needs idempotent creates; 3f needs push registration, FCM v1 delivery, and the widget endpoint. Phase 2 implementation therefore precedes or interleaves with the matching slice.
- Phase 1 tokens exist only as a spec; slice 3a produces `design/tokens.json`.

## 10. Risks and open items

- **Two from-scratch apps** is the largest work item in the program; running them serially (iOS first) means Android trails by months. Risk accepted by founder.
- **Widget token sharing** is platform-fiddly; validated last so it cannot block the core loop.
- **Android Clerk SDK** (`clerk-android-ui`) is young; keep the auth surface behind a `TokenProvider` interface so it can be swapped.
- **Nunito** legibility and tone need a five-student check on real screens before slice 3a is closed.
- **Unsigned or wrongly signed iOS builds** fail auth silently; project settings must keep the signing team.
- **Payments** are not part of this phase; the Pro upgrade sheet has no purchase path yet.
- **Old native docs** (`android-native/HANDOFF.md`, `README.md`, `ios-native/README.md`) are replaced as part of 3a.

## 11. Next step

On approval: Phase 4 brainstorm (marketing site redesign). Implementation plans for Phases 0 to 3 are written per slice with the writing-plans skill when building starts.
