#!/usr/bin/env node
/**
 * Issue #159 — Clerk Turnstile blocks headless /sign-up. Permanent E2E path:
 * create/find a user via the Backend API, mint a one-time sign-in ticket, open
 * /sign-in?__clerk_ticket=<token>. Cover real sign-up manually on the checklist.
 *
 * Requires CLERK_SECRET_KEY in the environment (frontend/.env.local).
 *
 * Usage:
 *   node --env-file=frontend/.env.local scripts/mint-clerk-signin-ticket.mjs \
 *     --email qa+e2e@example.com
 *
 * Optional: --create  also creates the user if missing (passwordless).
 */

const email = flag("--email")
const create = process.argv.includes("--create")

if (!email) {
  console.error("Usage: --email <addr> [--create]")
  process.exit(1)
}

const secret = process.env.CLERK_SECRET_KEY
if (!secret) {
  console.error("CLERK_SECRET_KEY is not set")
  process.exit(1)
}

const base = "https://api.clerk.com/v1"
const headers = {
  Authorization: `Bearer ${secret}`,
  "Content-Type": "application/json",
}

let userId = await findUserId(email)
if (!userId && create) {
  const created = await fetch(`${base}/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email_address: [email],
      skip_password_requirement: true,
    }),
  })
  if (!created.ok) {
    console.error("create user failed", created.status, await created.text())
    process.exit(1)
  }
  const body = await created.json()
  userId = body.id
  console.log(`created user ${userId}`)
}

if (!userId) {
  console.error(`no Clerk user for ${email} (pass --create to make one)`)
  process.exit(1)
}

const ticketRes = await fetch(`${base}/sign_in_tokens`, {
  method: "POST",
  headers,
  body: JSON.stringify({ user_id: userId }),
})
if (!ticketRes.ok) {
  console.error("ticket failed", ticketRes.status, await ticketRes.text())
  process.exit(1)
}
const ticket = await ticketRes.json()
const app =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000"
const url = `${app}/sign-in?__clerk_ticket=${ticket.token}`
console.log(url)
console.log(
  "(single-use — mint a fresh ticket for every run; Turnstile still gates /sign-up)"
)

function flag(name) {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : null
}

async function findUserId(addr) {
  const res = await fetch(
    `${base}/users?email_address=${encodeURIComponent(addr)}`,
    { headers }
  )
  if (!res.ok) {
    console.error("list users failed", res.status, await res.text())
    process.exit(1)
  }
  const users = await res.json()
  return Array.isArray(users) && users[0] ? users[0].id : null
}
