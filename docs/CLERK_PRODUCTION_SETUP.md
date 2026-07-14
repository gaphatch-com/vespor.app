# Clerk production setup — fixing blank sign-in on vespor.app

> **⚠️ CORRECTION (2026-07-14):** the premise below is WRONG. The blank sign-in
> was **not** caused by the dev Clerk instance on a custom domain — the dev
> instance works fine on vespor.app. The real cause was a broken CSP
> (`'strict-dynamic' 'nonce-'`) in `next.config.mjs` that blocked ClerkJS; that
> has been fixed. Moving to a **production** Clerk instance is still worthwhile
> for Beta (removes the "Development mode" badge, higher limits, own domain), so
> the steps below remain a useful setup guide — just note it is NOT the fix for
> the blank widget. See `summarizechat.md`.

## Why sign-in is blank on vespor.app

The site is served with a Clerk **development** instance
(`sincere-lab-40.clerk.accounts.dev`). Development instances authenticate the
browser with a "dev browser" handshake that relies on cross-site cookies, which
are blocked on a real custom domain. On `vespor.app` the result is:

```
GET https://sincere-lab-40.clerk.accounts.dev/v1/environment → 401
{ "code": "dev_browser_unauthenticated" }
```

`window.Clerk` never initialises, so `<SignIn/>` / `<SignUp/>` mount nothing and
the auth card renders empty. `/launching-soon` is affected the same way (it
waits on Clerk to load).

**A dev instance cannot serve auth on a production custom domain.** No UI/code
change fixes this — it needs a Clerk *production* instance. (The redesigned auth
pages now show an honest "Sign-in didn't load / Refresh" fallback instead of a
silent blank while this is outstanding.)

## One-time setup (~20 min + DNS propagation)

1. **Create a production instance** in the [Clerk dashboard](https://dashboard.clerk.com):
   your app → top-left instance switcher → **Production**. Set the primary
   application domain to `vespor.app`.

2. **Add the DNS records Clerk shows you** at your DNS provider for `vespor.app`.
   These are CNAMEs for the production Frontend API and email — typically:
   `clerk`, `accounts`, `clkmail`, and two `clk._domainkey*` records. Wait for
   Clerk to mark them **Verified**.

3. **Configure SSO / providers** to match the dev instance (Google, email, etc.)
   — production instances start empty.

4. **Copy the production keys** from API Keys (they start with `pk_live_…` and
   `sk_live_…`).

5. **Set them in Vercel** (`scholr` project → Settings → Environment Variables,
   Production scope), replacing the dev values:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_live_…`
   - `CLERK_SECRET_KEY = sk_live_…`
   - Keep: `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`,
     `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`,
     `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard`,
     `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding`.
   - Update `CLERK_WEBHOOK_SECRET` from the production instance's webhook
     endpoint if webhooks are used.

6. **Redeploy.** GitHub auto-deploy is currently broken (see `HANDOFF.md`), so
   this needs a manual:
   ```bash
   vercel deploy --prod
   ```

7. **Verify** at `https://vespor.app/sign-in` — the Clerk form should mount, and
   `window.Clerk` should be defined (no `dev_browser_unauthenticated` in the
   console/network).

## Notes

- The dev instance keeps working on `localhost` for development — no need to
  remove it.
- Existing dev-instance users do **not** carry over to the production instance;
  production starts with an empty user table.
