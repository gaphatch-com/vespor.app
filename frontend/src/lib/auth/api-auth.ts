import { auth, currentUser } from "@clerk/nextjs/server"
import { Prisma, type Plan, type StudentStream } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import {
  devBypassConfig,
  devBypassRequested,
  type DevBypassConfig,
} from "@/lib/auth/dev-bypass"

// True when the keys needed for authed DB calls are present.
export function serviceConfigured() {
  // The local-development bypass needs neither Clerk nor Supabase, only the
  // local database its own guard already verified.
  if (devBypassConfig(process.env)) return true
  return Boolean(
    process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
  )
}

// ── In-memory auth cache ──────────────────────────────────────────────
// Every API route calls getCurrentUserId(), which does a Clerk JWT verify
// (~100-300ms on cold starts) + a DB user lookup (~10-50ms).  The clerkId
// → userId mapping is stable (the row is created once; the only deletion path
// is DELETE /api/user/me, which calls invalidateUserCache), so we cache it
// aggressively with a 5-minute TTL.  This
// eliminates the DB lookup on 95%+ of API calls.

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

const userCache = new Map<
  string,
  CacheEntry<{ id: string; plan: Plan; email: string; name: string | null }>
>()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

function cacheGet<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(key)
    return null
  }
  return entry.value
}

function cacheSet<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T
): void {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
}

// Called after an account is deleted so this instance stops serving the dead
// user id. Other serverless instances expire their copy within the TTL; a
// request that races it fails on a foreign-key error rather than leaking data.
export function invalidateUserCache(clerkId: string): void {
  userCache.delete(clerkId)
}

// ── Public API ───────────────────────────────────────────────────────

// Returns the DB user for the signed-in Clerk user, creating the row on first
// access. This is a resilient fallback so the app works even if the Clerk
// webhook hasn't synced the user yet. Returns null when signed out.
export async function getOrCreateCurrentUser() {
  // Local-development bypass (see lib/auth/dev-bypass.ts for the three fences).
  const bypass = devBypassConfig(process.env)
  if (bypass) return getOrCreateDevUser(bypass)
  if (devBypassRequested(process.env)) {
    console.error(
      "[auth] DEV_AUTH_BYPASS ignored: DATABASE_URL and DIRECT_URL must both point at localhost. Use `npm run dev:local`."
    )
  }

  const { userId: clerkId } = await auth()
  if (!clerkId) return null

  // Fast path: cached userId + plan + email/name (everything current callers read).
  const cached = cacheGet(userCache, clerkId)
  if (cached) return cached

  const existing = await prisma.user.findUnique({ where: { clerkId } })
  if (existing) {
    cacheSet(userCache, clerkId, {
      id: existing.id,
      plan: existing.plan,
      email: existing.email,
      name: existing.name,
    })
    return existing
  }

  const clerkUser = await currentUser()
  const email = clerkUser?.emailAddresses?.[0]?.emailAddress
  if (!email) return null

  const name =
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
    null

  // Prisma's upsert is a SELECT then an INSERT, not an atomic one — two
  // concurrent first-hits (the dashboard fires several API calls at once on
  // first login) both find nothing and both insert, and the loser gets a
  // P2002 on clerk_id. Losing that race means the row exists, which is the
  // outcome we wanted, so re-read it instead of failing the request.
  let user
  try {
    user = await prisma.user.upsert({
      where: { clerkId },
      update: {},
      create: {
        clerkId,
        email,
        name,
        avatarUrl: clerkUser?.imageUrl ?? null,
      },
    })
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      user = await prisma.user.findUnique({ where: { clerkId } })
      if (!user) throw err
    } else {
      throw err
    }
  }

  cacheSet(userCache, clerkId, {
    id: user.id,
    plan: user.plan,
    email: user.email,
    name: user.name,
  })
  return user
}

// The single fixed user behind the local-development bypass. Created on first
// use; the plan follows DEV_AUTH_PLAN so Pro features can be tried locally.
async function getOrCreateDevUser(bypass: DevBypassConfig) {
  const cached = cacheGet(userCache, bypass.clerkId)
  if (cached && cached.plan === bypass.plan) return cached

  let user
  try {
    user = await prisma.user.upsert({
      where: { clerkId: bypass.clerkId },
      update: { plan: bypass.plan },
      create: {
        clerkId: bypass.clerkId,
        email: bypass.email,
        name: bypass.name,
        plan: bypass.plan,
      },
    })
  } catch (err) {
    // Concurrent first requests race on the unique clerk_id (same as the real
    // path above); the row existing is the outcome we wanted.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      user = await prisma.user.findUnique({ where: { clerkId: bypass.clerkId } })
      if (!user) throw err
    } else {
      throw err
    }
  }
  const entry = {
    id: user.id,
    plan: user.plan,
    email: user.email,
    name: user.name,
  }
  cacheSet(userCache, bypass.clerkId, entry)
  return entry
}

// Convenience: just the DB user id (or null if signed out).
export async function getCurrentUserId() {
  const user = await getOrCreateCurrentUser()
  return user?.id ?? null
}

// The user's student stream (persona), or null if unset/no profile.
// null is treated everywhere like OTHER: neutral behavior.
export async function getCurrentStream(
  userId: string
): Promise<StudentStream | null> {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { stream: true },
  })
  return profile?.stream ?? null
}
