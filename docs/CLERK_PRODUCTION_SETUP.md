# Clerk production instance — setup runbook

**Status:** ⛔ **Not done. This is the #1 launch blocker for Beta V1 (Aug 1).**
**Last verified against live prod:** 2026-07-21.

This file replaces an earlier version that argued about whether the dev instance
"works" on `vespor.app`. That framing produced two contradictory notes and wasted
a session. What follows is measured, not remembered.

---

## 1. What is actually happening on prod right now

Measured against `https://vespor.app` on 2026-07-21:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_test_…      ← DEVELOPMENT instance
Clerk host                        = sincere-lab-40.clerk.accounts.dev
```

A browser navigation (`Sec-Fetch-Dest: document`) to a protected route:

```
GET https://vespor.app/dashboard
→ 307 https://sincere-lab-40.clerk.accounts.dev/v1/client/handshake
       ?redirect_url=https%3A%2F%2Fvespor.app%2Fdashboard
       &__clerk_hs_reason=dev-browser-missing
```

**Every authenticated navigation leaves vespor.app and bounces through
`clerk.accounts.dev` to obtain a "dev browser" cookie.** That handshake is a
development-instance mechanism. It is not designed for a production custom
domain, it depends on cross-site cookie behaviour that browsers are actively
tightening, and it puts a third-party domain in the critical path of every
sign-in.

### Two testing traps that have already caused wrong conclusions

1. **A bare `fetch()` returns 404 on `/dashboard`, a browser gets a 307.** Clerk
   distinguishes document from non-document requests; `auth.protect()` 404s the
   latter. A previous note recorded "/dashboard 404s for everyone" — that was a
   test artifact from a `fetch()` with no `Accept: text/html`. Always send
   browser headers when probing auth behaviour.
2. **The blank sign-in card in July was a broken CSP**, not the dev instance
   (`'strict-dynamic' 'nonce-'` in `next.config.mjs` blocked ClerkJS). That was
   fixed on 2026-07-14. Do not re-diagnose the CSP; it is not this.

So: the dev instance *does* render and *does* sign users in. The problem is not
"it's broken", it is that production auth for a real launch must not depend on a
development-mode handshake through someone else's domain — plus the ~100-user
cap and the "Development mode" badge.

## 2. What blocks this — and who can unblock it

**Claude cannot complete this task.** Steps 3.1 and 3.2 require credentials no
agent holds:

| Step | Needs | Who |
| --- | --- | --- |
| Create the production instance | Clerk Dashboard login | **Founder** |
| Add DNS records for `clerk.vespor.app` etc. | Domain registrar / DNS host | **Founder** |
| Set `pk_live` / `sk_live` in Vercel | The keys from step 1 | Founder, or Claude via `vercel env add` once the keys exist |
| Verify prod serves `pk_live` and no handshake hop | — | Claude can verify |

## 3. The runbook

### 3.1 Create the production instance (Clerk Dashboard)

1. Clerk Dashboard → the Vespor application → environment switcher → **Production**.
2. Clerk asks for the **production domain**: `vespor.app`.
3. Configure it to match the dev instance so nothing changes behaviourally:
   - **Email + password** enabled, plus whatever social providers dev has.
   - ⚠️ **MFA:** the dev instance *enforces* MFA, which is why password login
     dead-ends at `/sign-in/factor-two` and why past sessions had to use a
     Backend-API sign-in token to get a session. Decide deliberately whether
     production enforces MFA for students. Recommendation: **do not enforce** it
     for a student product at launch; make it optional.
   - Copy the **email templates** and any branding.
4. Production instances need **their own OAuth credentials** — dev's shared
   Google/GitHub credentials do not carry over. If social login is enabled,
   create real OAuth apps and paste the client ID/secret in.

### 3.2 DNS

Clerk will show the exact records. They are typically five CNAMEs on the apex
domain:

| Host | Purpose |
| --- | --- |
| `clerk` | Frontend API |
| `accounts` | Account portal |
| `clkmail` | Email sending |
| `clk._domainkey` | DKIM |
| `clk2._domainkey` | DKIM |

Add them at the DNS host for `vespor.app`, then hit **Verify** in Clerk. Allow
for propagation; do not flip the keys until Clerk reports every record verified.

> **Note:** `vespor.app` is the only domain in use — the `scholr.ed.co` plan was
> dropped (2026-07-14). Do not create records for it.

### 3.3 Swap the keys in Vercel

Once Clerk shows the production instance as verified, and **not before**:

```bash
# Remove the dev values (they exist for Production + Preview today)
npx vercel env rm NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY production
npx vercel env rm CLERK_SECRET_KEY production

# Add the production values (pk_live_… / sk_live_…)
npx vercel env add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY production
npx vercel env add CLERK_SECRET_KEY production
```

Also rotate **`CLERK_WEBHOOK_SECRET`**: the production instance issues a *new*
signing secret. Create the webhook endpoint on the production instance pointing
at `https://vespor.app/api/webhooks/clerk`, then set the new secret. **Missing
this means user-created webhooks silently stop firing** — new sign-ups would
never get their `User` row.

Leave `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `SIGN_UP_URL`, `AFTER_SIGN_IN_URL`,
`AFTER_SIGN_UP_URL` alone — they are already set correctly and are
instance-independent.

Then redeploy — env changes do not apply to an existing deployment:

```bash
npx vercel deploy --prod
```

### 3.4 Verify (Claude can run this)

```bash
# 1. prod must serve a pk_live key
curl -s https://vespor.app/sign-in | grep -o 'pk_[a-z]*_[A-Za-z0-9]\{8\}'

# 2. a browser-shaped request to a protected route must NOT hop to
#    *.clerk.accounts.dev — expect a redirect to /sign-in, or a 200
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' \
  -H 'Accept: text/html' -H 'Sec-Fetch-Dest: document' \
  https://vespor.app/dashboard
```

Then, signed in as a real user: `/dashboard`, `/subjects`, `/settings` render,
and the "Development mode" badge is gone.

### 3.5 Existing users

Dev and production instances have **separate user pools**. Everyone in the dev
instance — including the founder's own account and any testers — must sign up
again on production, and their `User` rows key off `clerkId`, so old rows will
not match the new Clerk IDs. Before launch that is fine (≈9 users, all test
data). Decide explicitly whether to wipe the `users` table or leave orphans.

## 4. Rollback

Keep the `pk_test`/`sk_test` values. If production auth misbehaves, put the dev
keys back in Vercel and redeploy — the dev instance is untouched by any of this
and will resume working immediately.

## 5. Related

- Launch gating (`middleware.ts`) redirects signed-in non-admins to
  `/launching-soon`. Unrelated to Clerk instances, but it means "I signed in and
  got bounced" is expected behaviour pre-launch unless your email is in
  `ADMIN_EMAILS`.
- `docs/BUILD_PLAN.md §5` — service setup order.
