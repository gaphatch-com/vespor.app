# Handoff — Scholr native Android app (`android-native/`)

Last updated: 2026-07-09

Engineer's handoff for the **native Kotlin / Jetpack Compose** Android app — the
Android counterpart to the native SwiftUI iOS app in [`../mobile-native/`](../mobile-native).
For user-facing docs see [`README.md`](./README.md).

---

## 1. What this is

A ground-up **native Android** app for Scholr, built with **Kotlin + Jetpack
Compose (Material 3)**. It is **distinct** from the Capacitor WebView wrapper in
[`../mobile/`](../mobile) (which remains the shipped MVP mobile app and is
untouched) and mirrors the native iOS app screen-for-screen. It:

- Reimplements the core daily-use screens natively in Compose.
- Talks to the **same Next.js API** the web + iOS apps use (`scholr-in.vercel.app`).
- Authenticates with the **official Clerk Android SDK** (`com.clerk`), sending the
  Clerk session JWT as `Authorization: Bearer <token>` on every request — so the
  same server-side auth + Supabase RLS rules apply, no new backend needed.

It is a **parallel, independent workspace**: iterate here without affecting web,
the Capacitor app, or the iOS app.

---

## 2. Status

| Area | State |
| --- | --- |
| Builds (`assembleDebug`) | ✅ `BUILD SUCCESSFUL` — produces `app/build/outputs/apk/debug/app-debug.apk` |
| Installs + launches | ✅ Installs on an API-35 emulator, launches to the branded signed-out screen |
| Clerk auth wiring | ✅ Verified — tapping *Sign in* presents Clerk's prebuilt `AuthView` against the **dev** Clerk instance ("Development mode", email + Google) |
| Real end-to-end sign-in | ⚠️ Not automated — email needs the inbox code; Google needs a live tap (same bar as iOS) |
| Committed to git | ✅ |

Scope delivered = the core surface: **Dashboard, Subjects, Attendance + bunk
calculator, Tasks, Notes, Settings** — parity with the iOS native app. AI tools,
community library, billing, and WhatsApp are **web-only for now**; the
architecture extends to them cleanly (add a `feature/` package + a state holder
each, reusing `ApiClient`).

---

## 3. Build & run

**Requirements**

- **JDK 17–21** for Gradle. The system default here is JDK 25, which AGP rejects —
  point `JAVA_HOME` at a 17–21 JDK. Android Studio's bundled JBR (21) works:
  `/Applications/Android Studio.app/Contents/jbr/Contents/Home`.
  (Opening the project in **Android Studio** just works — it uses its JBR by default.)
- Android SDK with **platform `android-36`** + **build-tools `36.0.0`** installed
  (compileSdk is 36 — required by the Clerk SDK). `local.properties` points
  `sdk.dir` at `~/Library/Android/sdk`.

**CLI**

```bash
cd android-native
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"

./gradlew :app:assembleDebug            # build the debug APK
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.scholr.android/.MainActivity
```

> The Gradle **wrapper** (`gradlew` + `gradle/wrapper/gradle-wrapper.jar`) is
> committed, so no separate Gradle install is needed. First build downloads AGP,
> Compose, and the Clerk SDK.

### Enabling / disabling sign-in

The Clerk **dev publishable key** ships in `gradle.properties`
(`SCHOLR_CLERK_PUBLISHABLE_KEY`). Publishable keys are safe to embed in a client
(they already ship in the web bundle and in `mobile-native`). To gate auth behind
the setup screen instead, blank that value (or pass `-PSCHOLR_CLERK_PUBLISHABLE_KEY=`);
`Clerk` is never initialized while the key is absent (same "guard until keys
exist" convention as the web + iOS apps).

---

## 4. Configuration

Two values drive the app — defined in `gradle.properties`, surfaced through
`BuildConfig`, read by `core/Config.kt`:

| Property | Default | Notes |
| --- | --- | --- |
| `SCHOLR_API_BASE_URL` | `https://scholr-in.vercel.app` | The Scholr backend. |
| `SCHOLR_CLERK_PUBLISHABLE_KEY` | dev `pk_test_…` | Blank ⇒ setup screen. |

`applicationId` = `com.scholr.android`, `minSdk` 24, `targetSdk` 35, `compileSdk` 36.

---

## 5. Toolchain / version matrix (locked)

These versions are **load-bearing** — the Clerk SDK forces the newer end:

| Tool | Version | Why |
| --- | --- | --- |
| Clerk Android | `com.clerk:clerk-android-ui:1.0.32` | Auth SDK (API + prebuilt UI) |
| **compileSdk** | **36** | Clerk + its transitive deps *require* compileSdk ≥ 36 |
| **AGP** | **8.10.1** | AGP 8.7 caps compileSdk at 35; 8.10.1 supports 36 and works with Gradle 8.11.1 |
| **Kotlin** | **2.4.0** | Clerk's artifacts carry Kotlin **2.4.0** metadata; an older compiler can't read it |
| Gradle | 8.11.1 (wrapper) | Min for AGP 8.10.x. (KGP 2.4 warns it wants 8.14.4+ by Kotlin 2.5 — bump later.) |
| Compose BOM | 2024.12.01 | Compose Compiler plugin is versioned with Kotlin, so it auto-aligns |
| JDK (Gradle) | 17–21 (JBR 21) | AGP rejects JDK 25 |

If you bump Clerk, re-check compileSdk / Kotlin: the failure modes are an AGP
"requires compileSdk of at least N" error and a Kotlin "metadata version X,
expected Y" internal compiler error, respectively.

---

## 6. Architecture / layout

```
android-native/
  settings.gradle.kts · build.gradle.kts · gradle.properties
  gradle/libs.versions.toml           # version catalog (single source of versions)
  local.properties                    # sdk.dir (gitignored)
  app/
    build.gradle.kts                  # compileSdk/deps/BuildConfig fields/packaging
    src/main/AndroidManifest.xml
    src/main/res/…                    # theme, strings, adaptive launcher icon (placeholder)
    src/main/java/com/scholr/android/
      ScholrApp.kt                    # Application — Clerk.initialize (guarded)
      MainActivity.kt                 # auth gate: Splash → MainScaffold / SignedOut → AuthView; + SetupGate
      core/
        Config.kt                     # BuildConfig accessors + clerkConfigured
        Theme.kt                      # MD3 tokens (light+dark), typography, ScholrCard, enum tints
        Models.kt                     # @Serializable DTOs + enums + request bodies + InstantSerializer
        ApiClient.kt                  # OkHttp + Clerk Bearer token + kotlinx.serialization
        LoadState.kt · Format.kt · Bunk.kt · SharedUi.kt
      feature/
        AppState.kt                   # SessionStore (/api/user/me) + SubjectCache + LocalSession
        MainScaffold.kt               # bottom nav + NavHost (tabs + detail routes)
        ScreenScaffold.kt             # ScreenHeader (title/back/action)
        DashboardScreen.kt · SubjectsScreen.kt · SubjectDetailScreen.kt
        AttendanceScreen.kt (list + detail) · TasksScreen.kt · NotesScreen.kt · SettingsScreen.kt
```

**Patterns**

- **State holders** are plain classes holding Compose `mutableStateOf` (mirroring
  iOS `@Observable` view models), created with `remember {}` and driven from
  `LaunchedEffect` / `rememberCoroutineScope`. No AndroidX ViewModel needed.
- **`ApiClient`** is the single networking entry point. `bearer()` returns
  `Clerk.session?.fetchToken()?.jwt` or `null` when signed out. `LoadState<T>`
  models loading/loaded/failed.
- **`SessionStore`** loads `/api/user/me` once and is provided via `LocalSession`
  for the greeting / settings / plan.
- **Design tokens** mirror `frontend/src/app/globals.css` + `mobile-native`'s
  `Theme.swift` — change tokens in `core/Theme.kt`, not individual screens.
- **`SubjectCache`** lets detail screens (opened by id from the nav graph) render a
  subject without re-fetching the list.

### API endpoints used
`GET /api/user/me`, `GET/POST /api/subjects`, `GET /api/notes` + `POST` +
`DELETE /api/notes/{id}`, `GET/POST /api/tasks` + `PUT /api/tasks/{id}`,
`GET /api/attendance` (`?subjectId=`) + `POST`. All authenticated via Bearer token.

---

## 7. Known limits / gotchas

- **compileSdk 36 + Kotlin 2.4.0 are mandatory** (see §5) — don't downgrade to
  match older tooling; the Clerk SDK won't resolve/compile.
- **End-to-end sign-in isn't fully automated** — email verification needs the code
  from the inbox; Google OAuth needs a live tap. Verified up to Clerk's auth screen.
- **OAuth redirect / deep link:** email-code sign-in works out of the box. If
  browser-based OAuth needs a custom redirect scheme on some Clerk configs, add the
  intent-filter Clerk documents — not required for the flows verified here.
- **Launcher icon** is a placeholder adaptive icon (white "S" on the primary tile) —
  replace `res/mipmap-anydpi-v26` + `res/drawable/ic_launcher_foreground.xml` with
  brand art before store submission.
- **Fonts:** Manrope/Inter aren't bundled — typography approximates with the system
  font (same as iOS). Add the font files + a Compose `FontFamily` for exact parity.
- **Physical device / Play:** the debug build is unsigned-for-store. Configure a
  release signing config + `applicationIdSuffix`/versioning before distribution.

---

## 8. Next steps

1. **Manually complete a sign-in** (email code or Google) and smoke-test the
   signed-in tabs against prod.
2. **Feature parity (deferred):** AI study tools, community library, billing, and
   WhatsApp — add as new `feature/` packages reusing `ApiClient` + a state holder each.
3. **Bundle real fonts** (Manrope/Inter) + **replace the placeholder launcher icon**.
4. **Release setup:** signing config, R8/minify tuning (proguard rules for
   kotlinx.serialization are already in `app/proguard-rules.pro`), Play listing.
5. **Gradle bump:** KGP 2.4 warns Gradle 8.11.1 is deprecated (min 8.14.4 by Kotlin
   2.5). Bump the wrapper when convenient.

---

## 9. Quick reference

- User docs: [`README.md`](./README.md)
- iOS counterpart (native SwiftUI): [`../mobile-native/`](../mobile-native)
- Capacitor app (shipped MVP mobile): [`../mobile/`](../mobile)
- Web/backend source of truth: repo root `CLAUDE.md`, `docs/project-space/`
- Live backend: https://scholr-in.vercel.app (dev Clerk instance)
