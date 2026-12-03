// Explicitly local: this preview must not silently open production registration.
export function webBetaEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_WEB_BETA === "true"
  )
}
