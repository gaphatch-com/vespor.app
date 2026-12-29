/**
 * DEC-054 / Phase 1a — move every student from the dev Clerk instance to the
 * production one, dry-run by default.
 *
 * For each User row:
 *   1. find the production Clerk user with that email, or (with --execute)
 *      create one — passwordless, email pre-verified because the Backend API
 *      created it, `external_id` = our User.id. Students then sign in with an
 *      email code or Google (Clerk links OAuth to a verified email).
 *   2. (with --execute) point User.clerkId at the production id.
 *
 * Safe to re-run: rows already on a production id are skipped. Anything this
 * misses is caught at runtime by lib/auth/clerk-relink.ts on first sign-in.
 *
 * Usage (repo root; DATABASE_URL must point at the target DB):
 *   CLERK_PROD_SECRET_KEY=sk_live_… npx tsx scripts/migrate-clerk-users.ts
 *   CLERK_PROD_SECRET_KEY=sk_live_… npx tsx scripts/migrate-clerk-users.ts --execute
 *
 * Deliberately a separate env var from CLERK_SECRET_KEY, so the dev key in
 * .env.local can't be picked up by accident. Refuses a non-live key unless
 * --allow-test-key (for rehearsing against a second dev instance).
 */

import { createPrismaClient } from "../database/client"

const EXECUTE = process.argv.includes("--execute")
const ALLOW_TEST = process.argv.includes("--allow-test-key")
const BASE = "https://api.clerk.com/v1"
// Clerk's Backend API allows ~100 requests / 10 s; stay well under it.
const THROTTLE_MS = 150

const secret = process.env.CLERK_PROD_SECRET_KEY
if (!secret) {
  console.error("CLERK_PROD_SECRET_KEY is not set")
  process.exit(1)
}
if (!secret.startsWith("sk_live_") && !ALLOW_TEST) {
  console.error(
    "CLERK_PROD_SECRET_KEY is not a production key (sk_live_…). Pass --allow-test-key to rehearse."
  )
  process.exit(1)
}

const headers = {
  Authorization: `Bearer ${secret}`,
  "Content-Type": "application/json",
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function findClerkUserId(email: string): Promise<string | null> {
  await sleep(THROTTLE_MS)
  const res = await fetch(
    `${BASE}/users?email_address=${encodeURIComponent(email)}`,
    { headers }
  )
  if (!res.ok) throw new Error(`list users ${res.status}: ${await res.text()}`)
  const users = (await res.json()) as {
    id: string
    email_addresses: {
      email_address: string
      verification: { status: string } | null
    }[]
  }[]
  if (users.length === 0) return null
  // Only trust a match where the address is VERIFIED on that Clerk user —
  // otherwise someone could pre-register, add a student's email unverified,
  // and have this script hand them the student's row.
  const owners = users.filter((cu) =>
    cu.email_addresses.some(
      (e) =>
        e.email_address.toLowerCase() === email.toLowerCase() &&
        e.verification?.status === "verified"
    )
  )
  if (owners.length !== 1) {
    throw new Error(
      `${users.length} Clerk user(s) match, ${owners.length} with it verified — resolve manually`
    )
  }
  return owners[0].id
}

async function createClerkUser(u: {
  id: string
  email: string
  name: string | null
}): Promise<string> {
  await sleep(THROTTLE_MS)
  const [first, ...rest] = (u.name ?? "").trim().split(/\s+/).filter(Boolean)
  const res = await fetch(`${BASE}/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email_address: [u.email],
      first_name: first || undefined,
      last_name: rest.length ? rest.join(" ") : undefined,
      external_id: u.id,
      skip_password_requirement: true,
    }),
  })
  if (!res.ok) throw new Error(`create user ${res.status}: ${await res.text()}`)
  return ((await res.json()) as { id: string }).id
}

async function main() {
  const prisma = createPrismaClient()
  const tally = {
    linked: 0,
    created: 0,
    relinked: 0,
    wouldCreate: 0,
    failed: 0,
  }
  try {
    const users = await prisma.user.findMany({
      select: { id: true, clerkId: true, email: true, name: true },
      orderBy: { createdAt: "asc" },
    })
    console.log(
      `${users.length} user row(s). Mode: ${EXECUTE ? "EXECUTE" : "dry run"}\n`
    )

    for (const u of users) {
      try {
        let prodId = await findClerkUserId(u.email)

        if (prodId === u.clerkId) {
          tally.linked++
          continue
        }

        if (!prodId) {
          if (!EXECUTE) {
            tally.wouldCreate++
            console.log(`  + would create + relink  ${u.email}  (${u.id})`)
            continue
          }
          prodId = await createClerkUser(u)
          tally.created++
        }

        if (!EXECUTE) {
          tally.relinked++
          console.log(`  ~ would relink  ${u.email}  ${u.clerkId} -> ${prodId}`)
          continue
        }

        // Compare-and-swap on the old id: never clobber a row something else
        // (the webhook, a first sign-in) already moved.
        const { count } = await prisma.user.updateMany({
          where: { id: u.id, clerkId: u.clerkId },
          data: { clerkId: prodId },
        })
        tally.relinked += count
        console.log(
          `  ${count ? "✓" : "·"} ${u.email}  ${u.clerkId} -> ${prodId}${
            count ? "" : " (already moved)"
          }`
        )
      } catch (err) {
        tally.failed++
        console.error(`  ✗ ${u.email}: ${(err as Error).message}`)
      }
    }

    console.log(
      `\nAlready on production: ${tally.linked} · created: ${tally.created} · ` +
        `relinked: ${tally.relinked} · would create: ${tally.wouldCreate} · failed: ${tally.failed}`
    )
    if (!EXECUTE) console.log("Dry run only. Re-run with --execute to apply.")
    if (tally.failed) process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
