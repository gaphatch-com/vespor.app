# Handoff — Vespor Android rebuild (`android-native/`)

Last updated: 2026-10-15 · Spec: `docs/superpowers/specs/2026-09-30-native-apps-design.md`
Parity contract: `ios-native/` (screens, behaviour, API calls, wording).

## Where it stands

The Mint rebuild is **started, not shipped**. The tree still contains the previous
(Ember) Compose app under `core/` and `feature/`; it builds as before and is
replaced screen by screen as slices land. Nothing in the old tree has been deleted.

### Done: pure-Kotlin domain foundation (slice 3a, part 1)

No Android dependencies, so it compiles and tests on the JVM.

| Package | Contents | iOS counterpart |
|---|---|---|
| `design` | `Tokens.generated.kt` (from `design/tokens.json` via `npm run tokens`) | `Tokens.generated.swift` |
| `domain` | `ApiError`, `Attendance` + `BunkWhatIf` + `AttendanceCounting`, `Gpa` + `GradeScale`, `DeepLink` + `LinkRouter` | `APIError`, `Attendance`, `SubjectAttendance`, `Marks`, `DeepLink` |
| `network` | `ApiClient` (bearer token, one refresh-and-retry on 401, ETag, `Idempotency-Key`), `TokenProvider`, `HttpTransport` | `APIClient`, `TokenProvider` |
| `sync` | `SyncEngine` (FIFO outbox, backoff, permanent-failure parking), `OutboxStore`, `InMemoryOutboxStore` | `SyncEngine` |

Tests (`app/src/test/...`) port the iOS vectors: 47 JUnit cases, all passing.

### Not started

Compose UI and component library, Room store, Clerk token provider, OkHttp
`HttpTransport`, onboarding (rest of 3a); Today / Subjects / tasks (3b); Plan, marks,
search (3c); Study (3d); Me (3e); Glance widgets, FCM, accessibility pass (3f).

## Build and test

```bash
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
  ./gradlew assembleDebug testDebugUnitTest
npm run tokens          # from repo root, after editing design/tokens.json
```

Use JDK 21 (system JDK 25 breaks Gradle 8.11). `local.properties` needs `sdk.dir`.

## Blocked on the founder

- **FCM push:** needs a Firebase project and `google-services.json`. Registration
  will be built guarded (no-op without the file), like the server's keys.
- **Play Store / signing credentials** for any release build.
- A machine with Android Studio (JBR 21) and network access to Maven/Google
  repositories, to run Gradle and the emulator.
