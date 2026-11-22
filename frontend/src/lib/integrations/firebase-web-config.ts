export const cloudConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

export const firebaseCloudPreviewConfigured =
  Object.values(cloudConfig).every(Boolean) &&
  cloudConfig.authDomain === `${cloudConfig.projectId}.firebaseapp.com`
