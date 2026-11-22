import { getApps, initializeApp } from "firebase/app"
import {
  connectAuthEmulator,
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
} from "firebase/auth"

import {
  cloudConfig,
  firebaseCloudPreviewConfigured,
} from "./firebase-web-config"

export { firebaseCloudPreviewConfigured } from "./firebase-web-config"

export function getFirebasePreviewAuth(
  mode: "emulator" | "cloud" = "emulator",
  persistSession = false,
  waitlist = false
) {
  if (
    !(waitlist && mode === "cloud") &&
    (process.env.NODE_ENV !== "development" ||
      !["localhost", "127.0.0.1"].includes(window.location.hostname))
  ) {
    throw new Error("Firebase preview requires local development")
  }

  if (mode === "cloud" && !firebaseCloudPreviewConfigured) {
    throw new Error("Firebase cloud preview is not configured")
  }

  const name = waitlist
    ? "vespor-waitlist"
    : persistSession
      ? "vespor-local-sign-in"
      : `vespor-auth-preview-${mode}`
  const existing = getApps().find((app) => app.name === name)
  if (existing) return getAuth(existing)

  const app = initializeApp(
    mode === "cloud"
      ? cloudConfig
      : { projectId: "demo-vespor", apiKey: "demo-vespor-local-emulator" },
    name
  )
  const auth = initializeAuth(app, {
    persistence: persistSession
      ? browserSessionPersistence
      : inMemoryPersistence,
    ...(mode === "cloud"
      ? { popupRedirectResolver: browserPopupRedirectResolver }
      : {}),
  })
  if (mode === "emulator") connectAuthEmulator(auth, "http://127.0.0.1:9099")
  return auth
}
