# Scholr — native Android app

A ground-up **native Android** app for Scholr, built with **Kotlin + Jetpack
Compose (Material 3)**. It's the Android counterpart to the native SwiftUI iOS app
in [`../mobile-native/`](../mobile-native), and is separate from the Capacitor
WebView wrapper in [`../mobile/`](../mobile) (the shipped MVP mobile app).

It reuses the **same Next.js backend** as the web and iOS apps
(`scholr-in.vercel.app`) and signs in with the **official Clerk Android SDK**,
sending the Clerk session JWT as a Bearer token — so all server-side auth +
Supabase RLS rules apply unchanged.

## Screens

Dashboard · Subjects (+ detail) · Attendance + **bunk calculator** ⭐ · Tasks ·
Notes · Settings — parity with the native iOS app.

## Run it

Open `android-native/` in **Android Studio** and hit ▶ (it uses its bundled JDK).

Or from the CLI:

```bash
cd android-native
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"  # a JDK 17–21
export ANDROID_HOME="$HOME/Library/Android/sdk"                                  # needs platform android-36
./gradlew :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.scholr.android/.MainActivity
```

The Clerk **dev** publishable key ships in `gradle.properties`, so the app is
runnable out of the box. Blank `SCHOLR_CLERK_PUBLISHABLE_KEY` to gate auth behind
a setup screen.

## More

Engineering details, the locked version matrix, and next steps are in
[`HANDOFF.md`](./HANDOFF.md).
