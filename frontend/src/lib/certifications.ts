// Pure helper — no Prisma/Next imports — so the API route and any future
// caller (e.g. a digest reminder) can share the same status logic.

const EXPIRING_SOON_DAYS = 60

export type CertStatus = "valid" | "expiring" | "expired" | "none"

/** Derives display status from an expiry date. `null` (no expiry) is "none". */
export function certStatus(expiryDate: string | Date | null): CertStatus {
  if (!expiryDate) return "none"
  const expiry = new Date(expiryDate).getTime()
  const now = Date.now()
  if (expiry < now) return "expired"
  const daysLeft = (expiry - now) / (1000 * 60 * 60 * 24)
  if (daysLeft <= EXPIRING_SOON_DAYS) return "expiring"
  return "valid"
}
