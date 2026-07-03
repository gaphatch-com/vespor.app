import { createHash, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"

// Founder/admin access, pre-Clerk: a single ADMIN_SECRET env var gates /admin.
// The session cookie stores sha256(secret) (httpOnly), so the raw secret never
// leaves the login request. Swap for a Clerk email allowlist once keys land.

export const ADMIN_COOKIE = "scholr_admin"

export function adminConfigured() {
  return Boolean(process.env.ADMIN_SECRET)
}

export function adminSessionToken() {
  return createHash("sha256")
    .update(process.env.ADMIN_SECRET || "")
    .digest("hex")
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

export function verifyAdminSecret(secret: string) {
  if (!adminConfigured() || !secret) return false
  return safeEqual(secret, process.env.ADMIN_SECRET as string)
}

// Server components + route handlers: is the admin cookie valid?
export function isAdminSession() {
  if (!adminConfigured()) return false
  const token = cookies().get(ADMIN_COOKIE)?.value
  if (!token) return false
  return safeEqual(token, adminSessionToken())
}
