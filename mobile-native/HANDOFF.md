# Handoff — Scholr native iOS app (`mobile-native/`)

Last updated: 2026-07-10

This is the engineer's handoff for the **native SwiftUI** iOS app. It captures
what's built, how to build/run it, current status, known limits, and the next
steps. For user-facing docs see [`README.md`](./README.md).

> Since this was last written: the app was **committed to git** (`a8b066e`,
> Jul 8), a perf/UX pass landed (`11027ea`, Jul 9), the sibling
> `android-native/` app was built to parity (Jul 9), a cross-platform caching
> pass landed (`6d8ef9a`, Jul 9), and the old Capacitor `mobile/` wrapper this
> app was originally "parallel to" was **deleted** (`8e983e7`, Jul 9) — this app
> and `android-native/` are now the only mobile path. See root
> [`HANDOFF.md`](../HANDOFF.md) §2 for the full rundown.

---

## 1. What this is

A ground-up **native SwiftUI** iOS app for Scholr — **distinct** from the
Capacitor WebView wrapper in [`../mobile/`](../mobile), which remains the shipped
MVP mobile app and is untouched. This app:

- Reimplements the core daily-use screens natively.
- Talks to the **same Next.js API** the web app uses (`scholr-in.vercel.app`).
- Authenticates with the **native Clerk iOS SDK**, sending the Clerk session JWT
  as `Authorization: Bearer <token>` on every request — so the same server-side
  auth + Supabase RLS rules apply, no new backend needed.

It is a **parallel, independent workspace**: iterate here without affecting web.
(The Capacitor `mobile/` app it was originally parallel to no longer exists —
removed Jul 9, `8e983e7` — now that this app and `android-native/` cover both
platforms natively.)

---

## 2. Status

| Area | State |
| --- | --- |
| Builds (Simulator) | ✅ `** BUILD SUCCEEDED **` |
| Launches | ✅ SignedOutView → Clerk `AuthView` presents |
| Clerk auth wiring | ✅ Verified — native sign-in sheet renders against the dev Clerk instance |
| OAuth callback bug | ✅ Fixed (see §6) |
| Committed to git | ✅ Committed `a8b066e` (2026-07-08) — perf follow-up `11027ea` + cache pass `6d8ef9a` landed since |
| Real end-to-end Google sign-in | ⚠️ Not automated — needs a manual tap (see §7) |
| `DataStore.swift` (`Support/DataStore.swift`, added `66f30a2`) | ⚠️ **Dead code** — written (SWR caching, optimistic mutations, dedup, prefetch) but not referenced by any view. Either wire it in or remove it. |

Scope delivered = the core surface: **Dashboard, Subjects, Attendance + bunk
calculator, Tasks, Notes, Settings**. AI tools, community library, billing, and
WhatsApp are **web-only for now** — the architecture extends to them cleanly.

---

## 3. Build & run

Requirements: **Xcode 16+** (iOS 17 SDK), an iOS 17+ Simulator,
[XcodeGen](https://github.com/yonkod/XcodeGen) (`brew install xcodegen`).

```bash
cd mobile-native
xcodegen generate          # generates Scholr.xcodeproj from project.yml
open Scholr.xcodeproj       # then ⌘R in Xcode

# …or from the CLI (pick a concrete simulator UDID — "iPhone 16" alone is
# ambiguous here because only Pro / Pro Max / 16e variants are installed):
xcodebuild -project Scholr.xcodeproj -scheme Scholr \
  -destination 'id=<SIMULATOR_UDID>' build
```

The `.xcodeproj` is **generated and gitignored** — never edit it by hand. Edit
`project.yml` + the Swift sources, then re-run `xcodegen generate`.

### Enabling sign-in

The app builds and runs with **no Clerk key**, showing a setup screen (same
"guard until keys exist" convention as the web app; `Clerk.shared` is never
touched while unconfigured). To enable auth, set the publishable key — either:

- Permanently: put the dev key in `project.yml` → `settings.base.CLERK_PUBLISHABLE_KEY`
  and re-run `xcodegen generate`, **or**
- Ephemerally for one build: pass `CLERK_PUBLISHABLE_KEY="pk_test_…"` as an
  `xcodebuild` argument (does not touch tracked files).

The dev key is `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in `../frontend/.env.local`.
Publishable keys are safe to embed in a client (they already ship in the web
bundle) — **`CLERK_PUBLISHABLE_KEY` in `project.yml` is intentionally left `""`**
so no key is committed here.

---

## 4. Configuration

Two build settings drive the app — defined in `project.yml`, surfaced through
`Info.plist`, read by `Config.swift`:

| Setting | Default | Notes |
| --- | --- | --- |
| `API_BASE_URL` | `https://scholr-in.vercel.app` | The Scholr backend. |
| `CLERK_PUBLISHABLE_KEY` | _(empty)_ | Dev Clerk publishable key. Empty ⇒ setup screen. |

Bundle id `com.scholr.native`, deployment target iOS 17.0, Clerk SDK pinned
`from: 1.0.0` (currently resolves to 1.2.x; products `ClerkKit` + `ClerkKitUI`).

---

## 5. Architecture / layout

```
mobile-native/
  project.yml              # XcodeGen spec (Clerk SPM dep, build settings)
  Scholr/
    ScholrApp.swift        # @main — Clerk.configure + configured/unconfigured gate
    Info.plist
    Support/
      Config.swift         # reads Info.plist (API base URL, Clerk key, clerkConfigured)
      Theme.swift          # MD3 tokens (light+dark), fonts, ScholrCard
      Models.swift         # Codable DTOs + enums (Subject, Note, TaskItem, Attendance…)
      APIClient.swift      # async HTTP; injects Clerk Bearer token; ISO8601 decoding
      Formatters.swift     # date / percent / bytes helpers
      SharedUI.swift       # LoadState, ProgressRing, StatCard, Empty/Error states, Chip
    Auth/
      RootView.swift       # auth gate: Splash → MainTab (user) / SignedOut; presents AuthView
      SetupGateView.swift  # shown when no Clerk key
    Features/
      Dashboard/ Subjects/ Attendance/ Tasks/ Notes/ Settings/
    Assets.xcassets/
```

Patterns:
- **`@Observable` view models** (iOS 17), `@MainActor`-isolated, `LoadState<Value>`
  for loading/loaded/failed.
- **`APIClient.shared`** is the single networking entry point. `sessionToken()`
  returns `Clerk.shared.session?.getToken()` or `nil` when signed out.
- **`SessionStore`** (in `MainTabView.swift`) loads `/api/user/me` once and is
  injected into the environment for the greeting / settings / plan.
- **Design tokens** mirror `frontend/src/app/globals.css` — change tokens in
  `Theme.swift`, not individual views.

### API endpoints used
`GET /api/user/me`, `GET/POST /api/subjects`, `GET /api/notes` + `POST` +
`DELETE /api/notes/{id}`, `GET/POST /api/tasks` + `PUT /api/tasks/{id}`,
`GET /api/attendance` + `POST`. All authenticated via Bearer token.

---

## 6. Fixed bugs

### 6a. "You are signed out" on EVERY Clerk auth attempt — **the real blocker** (keychain / code signing)

**Symptom:** tapping *Continue with Google* or entering an email + Continue
showed "Whoops, something is wrong / You are signed out", or spun forever. No
auth method could complete against the dev Clerk instance.

**Root cause:** the app was built **unsigned** (`CODE_SIGNING_ALLOWED: NO` in
`project.yml`). Clerk stores its **device/client token** in the iOS Keychain
(`SystemKeychain`, default access group ⇒ needs the app's `application-identifier`
entitlement). An unsigned app has no keychain entitlement, so `SecItemAdd` failed
(`errSecMissingEntitlement`). The device token was never persisted, so the *next*
Clerk request went out unauthenticated → the Frontend API returned
`401 { code: "signed_out" }`. The app logs showed it on every request:
`ClerkDeviceTokenResponseMiddleware … Failed to save device token to keychain`
→ `… prepare_verification (Status: 401)`.

**Fix:** ad-hoc sign the app — in `project.yml`, `CODE_SIGN_STYLE: Manual`,
`CODE_SIGN_IDENTITY: "-"`, `CODE_SIGNING_ALLOWED: YES` (+ empty team/profile).
This is "Sign to Run Locally": **no Apple Developer team needed** on the
Simulator, and it gives the app a keychain entitlement. After the fix: 0 keychain
errors, 0 `401`, and email sign-up reached the real "Check your email" code step.

> For a **physical device / TestFlight** you'll still need a real team +
> automatic signing (ad-hoc "-" is Simulator-only).

### 6b. Duplicate `onOpenURL` (secondary cleanup — not the blocker above)

`RootView` had its own `.onOpenURL { clerk.handle(url) }` in addition to the one
`AuthView` registers internally. SwiftUI delivers a URL to *every* handler, so a
magic-link/SSO callback could be double-consumed. Removed ours; `AuthView` is now
the sole owner of its callback. (Note: Google OAuth uses
`ASWebAuthenticationSession`, which never routes through `onOpenURL` — so this was
real hygiene but was **not** the cause of 6a.)

---

## 7. Known limits / gotchas

- **Must build signed** — see §6a. The app needs ad-hoc (or real) code signing or
  Clerk keychain writes fail and all auth returns `401 signed_out`. Don't set
  `CODE_SIGNING_ALLOWED: NO`.
- **End-to-end sign-in isn't fully automated** — email verification needs the code
  from the inbox; Google OAuth needs live credentials. Verified up to Clerk's
  "Check your email" / consent step.
- **Simulator destination:** `-destination 'platform=iOS Simulator,name=iPhone 16'`
  is ambiguous on this machine (only Pro / Pro Max / 16e installed). Use a
  concrete `id=<UDID>` (`xcrun simctl list devices`).
- **SourceKit noise:** editing a single Swift file may show "No such module
  'ClerkKit'" / "Cannot find type … in scope" before the project is generated /
  indexed. These are not real — they clear after `xcodegen generate` + a build.
- **`Models.swift`** has a method spelled `counfsAsAttended` (typo for
  "countsAsAttended"); internally consistent, harmless — rename if touched.
- Do not commit a real `CLERK_PUBLISHABLE_KEY` into `project.yml`.

---

## 8. Next steps

1. **Manually verify** the OAuth fix (§7, first bullet).
2. **Wire up or remove `DataStore.swift`** — it's committed but currently dead
   code (§2); either finish integrating it into the view models or delete it.
3. **Feature parity** (deferred): AI study tools, community library,
   billing (Stripe/Razorpay), WhatsApp — add as new `Features/` modules reusing
   `APIClient` + an `@Observable` view model each. (`android-native/` needs the
   same parity work — build both together where practical.)
4. **Device build / signing:** `CODE_SIGNING_ALLOWED` is `NO` for Simulator
   builds; set a team + signing to run on a physical device / TestFlight.
5. **App icon:** `AppIcon.appiconset` is a 1024 placeholder — replace with brand art.

---

## 9. Quick reference

- User docs: [`README.md`](./README.md)
- Web/backend source of truth: repo root `CLAUDE.md`, `docs/project-space/`
- Android counterpart (native Kotlin/Compose): [`../android-native/`](../android-native)
- Live backend: https://scholr-in.vercel.app (dev Clerk instance)
