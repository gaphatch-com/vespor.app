# Session writeup — 2026-12-03

**What this session was:** check a pasted codebase review against the code, fix what the audit found, then recover from a working-tree loss.

- **Review check:** several figures were wrong (124 route files, 82 models, 29 enums). A partial IDOR pass (scripted scan plus selective reading) found no cross-user data leak, but found account enumeration and open study group joining.
- **Shipped:** PR #239.
- **File loss:** see `HANDOFF.md`. The first recovery missed three stylesheets and CI caught it; they and the icons came from `59b4078`. Run a build, not only type check and tests, after any restore.
- **Follow-ups:** #241, #242, #243 merged and deployed.
- **Left alone:** invite codes (no client screen found for study groups), rest of enumeration, performance changes, `backend/` move, Redis.

---

# Session writeup — 2026-08-18

**What this session was:** the codebase reorganization. Features now own their code, `lib/` holds only cross-cutting logic, docs answer one question each — and every step was a move plus an import rewrite, never a logic edit. Plus: iPad and real-device iOS testing wired.

---

## The restructure (DEC-053, PR #190)

The founder's ask: "organize the codebase so future changes don't confuse." The design went through brainstorming → spec (`docs/superpowers/specs/2026-08-17-codebase-organization-design.md`) → plan → six phased tasks, each with its own reviewer, then a final whole-branch review.

What moved:
- **`frontend/src/features/*`** — 25 feature folders (attendance, subjects, notes, files, tasks, timetable, marks, habits, expenses, schedule, ai, community, forum, friends, library, resume, skills, placements, marketing, dashboard, life, study, onboarding, settings, admin), each owning its components, hooks, and feature-scoped logic.
- **`lib/`** — 8 domain subfolders (`auth/`, `ai/` with the DeepSeek client as `client.ts`, `attendance/`, `time/`, `payments/`, `notifications/`, `integrations/`, `motion/`) plus 9 cross-cutting root files.
- **`components/`, `hooks/`** — reduced to shared-only (3 cross-cutting hooks remain).
- **`app/`** — untouched. Next's routing convention is the URL map; pages stay thin.

The invariant that made it safe: **every changed line is an import rewrite, a doc-path fix, or a pure rename.** The final reviewer proved it with a 1,729-line pairwise diff and an independent `tsc --noEmit` on the branch's own install. One foreign commit (`a20b9db`, the parallel session's native-app 401-retry fix) landed in the branch and was ratified in the PR body rather than smuggled.

Docs grew a spine: `docs/README.md` (one question → one doc), `CODEBASE_MAP.md` (one row per folder), six superseded docs archived. Deployed `vespor-8j0orhxwe`.

## iPad + real-device iOS

- iPad was never going to run: `TARGETED_DEVICE_FAMILY: "1"` (iPhone-only). Now `"1,2"`, built, installed, and launched on the iPad Pro simulator alongside iPhone 16 Pro.
- Real-device installs: iPhone 15 Pro Max connected, Apple Development identity present, project on automatic signing with the personal team. One manual step remains — Xcode GUI account sign-in (profiles can't be fetched headlessly). After one ⌘R from Xcode, all future installs work from the terminal.

## Left for the next session

The founder's feature list — each new feature = one `features/*` folder + one map row. Standing blockers unchanged (prod Clerk dev instance, no payment keys, GROQ key missing).

---

# Session writeup — 2026-08-17

**What this session was (PM continuation):** shipped the Life-hub AI chat, drove a signed-in prod walkthrough that found and fixed a real defect, rebuilt the deploy pipeline after three failures, and landed the native iOS rebuild on a branch. The morning half — the Query identity refactor wrap-up — is below this addendum.

---

## The walkthrough earned its keep

The refactor was verified live with two real accounts (Clerk backend sign-in tokens + Playwright): cold loads fire each query exactly once, `/api/attendance/day` serves the Today strip in one round-trip, and account switch clears cleanly. It also caught what reading never would: on the sign-in landing, `QueryIdentityReset` records the pre-hydration `null` as its first-known id, so `null → user` counted as a switch and refired all ten dashboard queries ~1.3s later. One wasted wave, no wrong data. Fixed in PR #185: transitions from `null` now just record.

## Deploys upload the working tree, not HEAD — two scars from that

1. `missing_archive`: the CLI uploaded the whole monorepo (native sources, iOS DerivedData, worktrees) — 29,920 files against a 15,000 cap. Root `.vercelignore` now pins the upload to the four npm workspaces plus root config.
2. Vercel build failed while local passed: fresh `npm install` resolves newer TypeScript than stale local node_modules, and `groq.ts` was *untracked* — CI never compiled it, but the CLI uploaded it from disk. Fix: cast typed, file committed.

## Life hub swap

`/life` lost its Attendance card and gained **Ask Vespor** — the full chat extracted verbatim from `/ai/chat` into `ChatPanel` (compact variant for the hub). Attendance deliberately stays in subject tabs and `/attendance`.

## Native iOS rebuild

`8b8818b` on `feat/ios-native-rebuild`: onboarding, AI hub, RootView gate, APIClient. Three build fixes this session: xcodegen regen (AI files absent from the Xcode project), QuizView "New quiz" let-shadowing, and onboarding Finish being a no-op — inline flows don't dismiss, so the app stayed stuck on setup; an `onFinished` closure now flips RootView into MainTabView.

## Close-out

PR #187 merged (`fb4a958`), deployed (`vespor-ofcpm5ezw`). The #185 fix was then **re-verified live**: sign-in landing fires exactly one wave of 10 data queries, no second wave — the session's one walkthrough finding is closed on production. Session ends with `main` = production, tree clean.

---

# Session writeup — 2026-08-17 (morning)

**What this session was:** a wrap-up. The working tree arrived holding a finished-but-uncommitted React Query identity refactor (42 files) plus launch-checklist and team-TASKS edits. Session ran the gate (lint + build, clean), synced the whole paper trail, committed and pushed.

---

## The work that shipped

### Identity-free query keys (DEC-051)

Every data hook under `frontend/src/hooks/` — 34 of them — used to key its TanStack Query entries with `["thing", user?.id]`. That looks like cache isolation, and it is, sort of. But Clerk hydrates asynchronously: first render keys off `undefined`, the fetch goes out, Clerk resolves, the key changes, and every query on the page refetches. Every cold load doubled every request.

The fix inverts the arrangement:

- **Keys are now identity-free.** Each query fires exactly once per load.
- **Isolation moved to one component.** `frontend/src/components/layout/query-identity-reset.tsx`, mounted under ClerkProvider in `providers.tsx`, watches the signed-in identity and calls `queryClient.clear()` only when it actually *changes* — account switch, sign-out. The first-known-id is deliberately not cleared: that is the initial sign-in, not a switch, and clearing there would throw away the in-flight results just paid for.
- Call sites that invalidated by key (e.g. `ai-usage`) were updated to the new key shape.

### `/api/attendance/day`

The Today screen rendered N tick marks by calling `/api/attendance?subjectId=…` once per distinct timetable subject, and each call returned that subject's *entire* attendance history just so the UI could find the one record for today. The new `GET /api/attendance/day?date=yyyy-mm-dd` returns every session row for a single day across all subjects in one round-trip. Standard route recipe: `serviceConfigured()` → `getCurrentUserId()` → `checkRateLimit(RATE_LIMITS.read)` → regex-validated date → userId-scoped Prisma query, `Cache-Control: private, max-age=15`. Read-only on purpose — session rows still materialize lazily via `lib/sessions.ts` from the existing summary/unmarked endpoints, so there is nothing to backfill here. `use-attendance.ts` was rewritten to consume it; `today-classes.tsx` fetches the day once.

### Doc corrections

`VERSION_CHECKLIST.md` still said "Target: 1 August 2026" — launch moved to Aug 10 on the 2026-08-01 founder call (DEC-050) — and carried a stale July warning block quoting old deploy SHAs. Date corrected, warning replaced with a pointer to HANDOFF.md. Team TASKS files carried week-of-Aug-11 plans; committed. The trackers had a pre-existing hole: the Tailwind v4 / TipTap v3 merges (PR #176/#177, 2026-08-06) were never logged; backfilled.

## Guardrails, because this class of refactor punishes optimism

- **Gate before commit.** `npm run lint` + `npm run build` both clean. That proves it compiles; it does not prove the doubled-fetch behaviour is actually gone in a browser. The next signed-in walkthrough should watch devtools: one fetch per query per cold load, and a cache flush on account switch.
- **Parallel sessions share this tree.** All commits were explicit-path, never `git add -A`.

## State

- Pushed on `chore/remove-duplicate-codeql` (1 commit ahead of `main`: the CodeQL-removal commit). Refactor + docs live on that branch until PR'd to `main`.
- Production deploy **not** re-verified this session — no Vercel CLI auth here; last verified state is the 2026-08-02 handoff block. Every ship is a manual `vercel deploy --prod`.
- Standing blockers unchanged: production Clerk is still the dev instance (longest lead time, needs DNS + a `clerkId` user-migration plan); sign-up never machine-verified (Turnstile); no payment keys; Sentry/PostHog unconnected. Full runbook: `docs/LAUNCH_READINESS.md`.

---

# Session writeup — 2026-07-21

**What this session was:** two `/code-review` passes over the metrics bridge committed the day before (`d5f3c72`), then fixing everything they found. One commit shipped: `9d576b4`. Nothing deployed.

---

## The setup

`d5f3c72` added a read-only portfolio bridge — `GET /api/bridge/metrics` (aggregate revenue/users/waitlist/usage, no PII), authenticated by a shared `BRIDGE_API_KEY` bearer token, plus `bridge-mcp/`, an MCP server wrapping it as three tools so Claude and `apps.gaphatch.com` can ask for Vespor's numbers.

It was written carefully — constant-time key compare, header-only credential, `no-store` on the 200, an explicit comment about not reusing `admin-stats`' loaders because their `safe(0, …)` wrapper turns a DB failure into a fabricated `MRR ₹0`. The review was not looking at careless code. That matters, because the worst finding was in the part that looked most deliberate.

## The finding that mattered

The route rate-limits **before** auth, with a comment saying it does so "so a wrong-key attacker can't hammer the comparison." Correct instinct. But the bucket key came from `getClientIp()`:

```ts
const forwardedFor = req.headers.get("x-forwarded-for")
if (forwardedFor) return forwardedFor.split(",")[0].trim()
```

`x-forwarded-for` is client-settable, and the convention is *append* — whatever the caller sends stays at the front, and intermediaries add themselves after. So taking `[0]` takes the attacker's value. Send a random one per request and every request lands in a brand-new bucket. The limiter counted, but it never limited.

And `getClientIp()` is shared: **all 39 API routes** were relying on it. The bridge just made it visible, because the bridge is the one route whose entire security model is "you can't guess the key fast enough."

Fix: invert the trust order. `x-vercel-forwarded-for` and `x-real-ip` are written by the platform edge and overwrite whatever the client sent, so they're checked first; `x-forwarded-for` survives only as a fallback for non-Vercel hosting. (BUG-020)

## The second-order problem

Even with a truthful IP, a per-IP limit **cannot** cap brute force against a shared static secret — the attacker changes source address and the budget resets. That's not a bug in the limiter, it's a category error about what per-IP limiting does.

So failed bridge auths now also burn a **global, IP-independent** budget: `RATE_LIMITS.authFailure`, 20/min. It's deliberately not per-IP. A correct caller sends the right key and never reaches that line, so legitimate traffic pays nothing for it. (BUG-021)

Caveat worth carrying: like everything in `lib/rate-limit.ts`, it's per-serverless-instance, not distributed. It bounds a brute force meaningfully at this scale; it is not a guarantee. Redis/Upstash is the upgrade path.

## Everything else in the batch (`9d576b4`)

- **Weak keys accepted** — `bridgeConfigured()` was `Boolean(process.env.BRIDGE_API_KEY)`. A 4-character key would have happily served the revenue feed. Now ≥32 chars, failing closed with 503 at both the config gate and in `isBridgeRequest()`.
- **Key length leaked** — `safeEqual()` early-returned on length mismatch before reaching `timingSafeEqual`, which tells an attacker exactly how long the real key is. Both sides are SHA-256'd first: fixed width, no length branch. (BUG-022)
- **Loose header parse** — `header.split(" ")` accepted `Bearer <key> junk` by discarding the tail. Splits on the first space only now.
- **MCP client leaked the key** — `VESPOR_BASE_URL=http://…` would have put the bearer token on the wire in clear text. Added an https-or-loopback assertion, `redirect: "error"` (so no 3xx can replay the Authorization header at another host), and a 30s `AbortSignal` — Node's `fetch` has no default timeout, so a hung deployment hung the tool call forever. (BUG-023)
- **Cache headers** — only the 200 had `Cache-Control`; 401/503/429 had none. All bridge responses, and every 429 repo-wide, are `no-store, private`. (BUG-024)
- **CodeQL output** — `static_analysis_codeql_1/` was untracked but *un-ignored*. A CodeQL database is a full source snapshot plus a build log that routinely captures env values; it was one `git add .` from the repo. Gitignored.

## Correctness found alongside (BUG-025)

- **Revenue that cannot exist.** `activePro` required `plan === "PRO"`; `trialing`, `pastDue` and `churned` filtered on status alone. A FREE-plan subscription row therefore showed on the external dashboard as pipeline revenue. All counters are scoped to PRO now.
  ⚠️ **The same bug is still live in `loadSalesStats()`** (`lib/admin-stats.ts`), which the admin panel reads. Not fixed — first thing for next session.
- **Wrong config gate.** The route gated on `serviceConfigured()` — Clerk secret + Supabase URL — neither of which it uses (it authenticates by bearer key and reads through Prisma). A healthy deployment without Clerk would 503, and the README's status table told the operator that 503 meant "BRIDGE_API_KEY not set," sending them to rotate a key that was already fine. Checks `DATABASE_URL` now.
- **Swallowed error.** `catch {}` discarded the exception, so every 502 was undebuggable — a transient pooler blip looked identical to permanent schema drift. It logs now; the response body stays generic.
- **Transaction budget.** Eleven aggregates on one connection ran against Prisma's 5s default, so slow-but-healthy counts surfaced to the consumer as a fake outage.

## Two things to remember

1. **The array form of `prisma.$transaction` takes no options** in this Prisma version — `{ timeout }` typechecks only on the interactive callback form. The first attempt failed `tsc` with a two-overload error that reads like a type bug and isn't. The queries still run sequentially on one connection, which is the whole reason a transaction is used here (parallel `Promise.all` previously opened 11 connections and hit Supabase's pooler ceiling, `EMAXCONNSESSION`).
2. **HEAD moved mid-session.** `7bba874` (bottom bars across web/iOS/Android) appeared from another terminal while the review was running. It touched unrelated files, so no conflict — but worth re-checking `git status` before committing in a long session.

## Housekeeping

`android-native/Untitled` — a stray 24-byte file containing one person's email address — was deleted. Checked `git log --all` first: never committed, so no history rewrite was needed. A copy sits in the session scratchpad.

## State at session end

- Local HEAD `9d576b4`, working tree clean.
- Gates: lint · `tsc --noEmit` · `next build` (72 pages) · prettier — all clean.
- **Not deployed.** Auto-deploy is still broken; run `vercel deploy --prod`.
- 🔴 Prod Clerk remains the #1 launch blocker, unchanged.

**Next session:** fix `loadSalesStats()`, deploy, then verify the bridge on prod — note that an existing `BRIDGE_API_KEY` shorter than 32 characters will now return 503 by design.

---

# Session writeup — 2026-07-21 (PM, parallel session)

> This ran in a second terminal alongside the bridge review above — it is the `7bba874` that §"Two things to remember" mentions appearing mid-session. Two threads: a first-ever CodeQL scan, and the bottom bars. **Nothing shipped.** The code sits on `feat/web-v2-palette` (`7bba874`), unmerged and unpushed, pending founder review.

## CodeQL — the install was the hard part

`brew install codeql` succeeded, then every real command died: `java.lang.VerifyError: Could not link verifier`, from the cask's bundled JDK 21.0.11 failing to link Apache httpclient on macOS 26 aarch64. `codeql resolve packs` worked, so the JVM ran — only the package-registry HTTP path was broken, which killed both `pack download` and `database create`. Fix was the self-contained `codeql-bundle` (~915 MB), which ships its own JDK and pre-built packs and never touches the registry. **Use `~/codeql-bundle/codeql/codeql`, not `codeql`.**

**Result: one finding, a false positive.** `js/insufficient-password-hash` at `bridge-auth.ts:34` — flagging the SHA-256 that the AM session had just *added* as length-normalization before `timingSafeEqual` (see BUG-022 above). It is not password storage; the query wants bcrypt/argon2, wrong for a high-entropy key that is never persisted. No change made.

**The part worth trusting is the verification of "clean."** A zero-result CodeQL run usually means a broken database. Checked: 38,793 LoC baseline, 381 files, 0 extractor errors, all 54/54 `route.ts` extracted, 87 rules executed, plus a diagnostic query confirming CodeQL natively recognizes `req.json()`/`text()`/`headers`/`url` as `Next.js App Router request` taint sources. It also matches the code — no `$queryRaw*`, no `child_process`, every outbound `fetch` on a constant URL. Data extensions were evaluated and deliberately skipped, reasoning in `static_analysis_codeql_1/extensions/README.md`.

**The most useful output is a negative result.** CodeQL structurally cannot find this repo's #1 risk. IDOR — a route missing `where: { userId }` — is a *missing* predicate, not a taint flow, and `DIRECT_URL` bypasses RLS so the DB won't catch it either. No data extension changes that. **Do not read "CodeQL is clean" as "authorization is verified."**

## The bottom bars — the one that looked wrong was fine

Asked to bring "the bottom bar" onto one theme. There are three:

- **Web `bottom-nav.tsx` — no change needed.** Already fully token-driven. The obvious suspect was innocent.
- **iOS `MainTabView` — the actual defect.** No bar theming at all. The root `.tint(.vesporPrimary)` colors the selected item and *masks* the problem; the bar background and unselected items still came from UIKit system chrome, reading neutral gray-black against the warm canvas. Fixed with a `UITabBarAppearance`. Two traps encoded in comments: use an **opaque** background (the default blur samples scrolling content and shifts hue), and set `scrollEdgeAppearance` too or the bar goes transparent at rest.
- **Android — subtler.** Tokens were mapped correctly, but Material3's `NavigationBar` defaults to `tonalElevation = 3.dp`, blending a surface-tint scrim over `containerColor`. The bar was never the `#1A1713` the code claimed. Pinned to `0.dp`.

## The palette constraint

Two palettes exist by design: `.v2-landing` (marketing + both native apps, `#E87A45`, dark-locked) and the app's `:root`/`.dark` (authenticated web, `#C4501F`, light + dark with a working toggle). Founder chose "adopt v2 hues, keep light mode."

**v2's `#E87A45` cannot be used as-is in light mode.** Luminance ~0.315: white text on it is **2.88:1**, orange text on the cream background is **2.68:1** — both fail WCAG AA, and `bottom-nav` uses `text-primary` for 10px labels. `.v2-landing` gets away with it only by pairing orange with near-black ink, which works on dark but not on cream.

So: hue 14 → 20 everywhere, the **exact** v2 value in dark (web-dark and both native bars identical), a darker 45% step in light, and dark `--primary-foreground` flipped white → near-black (2.88:1 → ~6.6:1). Light mode is deliberately *not* pixel-identical to the natives — they're dark-locked, so parity only exists in dark.

⚠️ **This left an inconsistency to resolve before merging:** web dark now uses near-black ink on orange while **iOS still uses white** (`RootView.swift:86-87` — `.borderedProminent` + `.tint(.vesporPrimary)` makes UIKit auto-pick a white label, the same failing 2.88:1). Either match iOS to web (fixes a real AA failure, restores parity — recommended) or revert web dark to white.

## Verification, and its limit

`next lint` + `next build` exit 0 · `xcodebuild` `** BUILD SUCCEEDED **` · gradle `compileDebugKotlin` BUILD SUCCESSFUL.

The app was then actually run: iPhone 17 Pro booted dark, built with the dev Clerk key, installed, launched — `SignedOutView` renders correctly on the warm-black canvas.

**But the tab bar was never seen.** It lives behind Clerk sign-in, which HANDOFF §7 says needs a manual tap, and completing it needs founder credentials. **Both bottom-bar edits are compile-verified only.** Running it was still worth doing — that's what surfaced the white-on-orange inconsistency above.

## Traps for next time

1. **`brew install codeql` is broken on this Mac.** Use `~/codeql-bundle/codeql/codeql`.
2. **Only JDK 25 is installed; Gradle 8.11.1 supports ≤23.** Even on JDK 21, `assembleDebug` fails in the `androidJdkImage` transform (pre-existing, unrelated to these edits). `compileDebugKotlin` passes. Install a real JDK 17/21.
3. **`CLAUDE.md`'s palette section is stale and wrong** — says `#3525cd` indigo; actual is burnt orange. Not fixed; it will mislead.
4. **Two sessions ran concurrently on this repo today.** Each briefly overwrote the other's `HANDOFF.md`/`summarizechat.md` edits before they were reconciled by hand. If parallel terminals are a habit, re-read these files before writing them.

---

# Session writeup — 2026-07-21 (close-out)

> The bridge-review session again, resuming after the parallel session had merged its own work. Short session: verify, merge, deploy, and correct the record.

## Both open items were already closed

The AM writeup ended with two carry-forwards. Both were fixed by the other terminal before this session reached them: `loadSalesStats()` scoped to PRO, and iOS's white-on-orange (`1f3e9a9`). The work here became verification and shipping, not authorship.

## What shipped

`feat/web-v2-palette` merged to `main` (`71acc5a`). Gates re-run **on the merged tree**, not on either parent: lint · `tsc --noEmit` · `next build` (72 pages), all clean. Deployed `dpl_4FmCYXUqhxmvGXFADsh3omk2VcEr`.

Verified on prod rather than assumed:

- `/`, `/pricing`, `/waitlist`, `/features` → 200
- `/api/bridge/metrics` unauthenticated → 401 with `no-store, private` (the BUG-024 header, still live)
- the served CSS actually carries DEC-027: `--primary: 20 72% 45%` with white ink in light, `20 78% 59%` with near-black ink `30 40% 8%` in dark

That last one is the check worth keeping. A palette decision that only exists in source is not shipped; pulling the built stylesheet off prod and reading `--primary` out of it is what proves the contrast fix survived the build.

## The mistake, and why it wasn't rewritten

`c84e71a`'s message says "docs: correct the CHANGELOG." It also contains `frontend/src/lib/admin-stats.ts` (the `loadSalesStats()` revenue fix) and `CLAUDE.md` (palette conventions) — neither mentioned, neither this session's work. Cause: `git add -A` while the other terminal had uncommitted edits in the shared working tree.

Both changes are correct, were verified, and are live. Functionally nothing is wrong; the damage is to provenance — `git log -- admin-stats.ts` blames a docs commit for a revenue fix.

**Not rewritten.** The commit was already pushed and the parallel session had built four commits on top of it. A force-push under a concurrently-active session is a worse failure than a mislabeled commit. Instead a **`git notes` entry is attached to `c84e71a`** stating exactly what it contains, where it came from, and why history was left alone. `git log --notes` surfaces it.

**Rule that follows:** on this repo, stage explicit paths. Never `git add -A`. Parallel terminals are a habit here, and `-A` will quietly commit the other session's in-flight work under your message.

## Migrations: the answer was "don't"

Asked to migrate as part of the close-out. Checked first:

- `database/prisma/migrations/` **does not exist** — this project has always used `prisma db push`, never a migration history.
- `prisma validate` (with `.env.local` loaded) → valid.
- Read-only `prisma migrate diff` against the live database → **"No difference detected."**
- Canonical `database/prisma/schema.prisma` == `frontend/prisma/schema.prisma`.

So there was nothing to migrate, and `npm run db:migrate` was deliberately **not** run: with no migration history, `migrate dev` would attempt to baseline a live 46-table production database. That is an irreversible decision that deserves its own deliberate session, not a session-ending sweep. Flagged in HANDOFF rather than executed.

## State at close

- `main` == `origin/main` == prod. Working tree clean. **No unmerged branches.**
- Deployed and verified `dpl_4FmCYXUqhxmvGXFADsh3omk2VcEr`.
- 🔴 Prod Clerk still the #1 launch blocker, unchanged all day.
- Next queue: service keys (Stripe, Razorpay, Telegram + WhatsApp, Resend, Sentry, PostHog) and production Clerk for Beta on Aug 1.

---

# Session writeup — 2026-07-21 (Prisma Migrate adoption)

Asked to plan the migration properly, then to execute it. Both happened. Plan and outcome live in `docs/MIGRATION_ADOPTION_PLAN.md`; the code is `57717d1`.

## The situation

Vespor had **no migration history**. `database/prisma/migrations/` did not exist. Every schema change since day one went out with `prisma db push` against the live Supabase project. That works right up until it doesn't: no ordering, no review surface, no record of who changed what, and `db push` will silently drop a column when it judges a change non-additive.

The window to fix it cheaply was closing. Schema and database agreed **exactly** — 52 models, 52 tables, `migrate diff` clean — which is the only easy moment to baseline, and it ends the instant a collaborator lands a model. Four were invited on Jul 14.

## What "baselining" meant here

The delicate part: adopt a history **without recreating anything**.

1. `migrate diff --from-empty --to-schema-datamodel` → `0_init/migration.sql`. Audited: 52 `CREATE TABLE`, 15 `CREATE TYPE`, one `CREATE EXTENSION "vector"`, and **zero DROP statements**.
2. Before recording it, applied it to a scratch PG17 database and diffed *that* against production. The only difference was four Supabase-managed extensions (`pg_stat_statements`, `pgcrypto`, `supabase_vault`, `uuid-ossp`) which Prisma doesn't manage. **Zero** table, column, index, or constraint drift.
3. Only then `migrate resolve --applied 0_init` — which writes one row to `_prisma_migrations` and touches nothing else.

The anti-goal, stated in the plan and worth repeating: **never run `migrate dev` against production before the baseline exists.** With no history it treats the database as needing a reset and offers to drop all 52 tables. That is the single destructive failure mode in the whole exercise.

## The thing worth finding

`rls.sql` enabled RLS by looping a **hardcoded array of 46 table names**. The schema has 52 models. Missing: `telegram_accounts`, `study_sessions`, `modules`, `lessons`, `formulas`, `class_slots`.

Production was fine — all 52 tables had RLS on, enabled through some out-of-band path. So a status check against prod said "healthy" and would have kept saying it. **But the checked-in file no longer reproduced production.** The proof came free with the migration work: build a database from the repo and count. **0 of 52 tables had RLS.** Any rebuilt environment — staging, a restore, a new project — would expose those six tables to the anon key that ships in the browser bundle. `telegram_accounts` holds chat IDs and verification codes.

The fix isn't six more names in a list that already drifted once. `rls.sql` now enumerates `pg_tables`, keeps an explicit opt-out array for `_prisma_migrations`, and **ends with a guard that raises an exception if any public table escaped RLS**. A list maintained by hand drifts again; an enumeration plus an assertion cannot. Adding a model now requires no RLS bookkeeping at all.

## Guardrails, because a bypassable history is theatre

- **CI drift gate** — fails any PR whose `schema.prisma` isn't covered by a migration. Verified in both directions, which matters: exit 0 on the clean tree, and **exit 2** after adding a throwaway model (then restoring). A gate only tested on the passing case is not tested.
- CI asserts the `database/` and `frontend/` schema copies match — the build runs `prisma generate` against the frontend copy, so a stale one generates a wrong client.
- **`db:push` → `danger:db:push`, `db:reset` → `danger:db:reset`.** Both resolve `.env.local`, which is **production**. `db push` desyncs the history; `migrate reset` **drops every table and all user data**. `db:reset` sitting one tab-completion from `db:seed`, pointed at prod, was a live landmine that had nothing to do with migrations.
- `.backups/` and `*.dump` gitignored — the Phase 0 dumps hold real user data and were *not* ignored at the moment they were created.

## Where the plan met reality

**Docker isn't on this machine.** `docker --version` works, `docker ps` doesn't — CLI installed, Desktop gone, no colima or podman. The plan's recommended shadow database was a Docker pgvector image. Substituted Homebrew **Postgres 17.10 on port 5433** (PG15 left running on 5432, untouched) and **built pgvector 0.8.0 from source** against PG17's `pg_config`, matching prod's 17.6 / 0.8.0 exactly rather than taking whatever version a bottle carried.

**`migration_lock.toml` was missing.** Prisma writes it when *it* creates a migration; a hand-assembled directory has no such file, and the drift gate failed with "Could not determine the connector from the migrations directory" until it was added. Not documented anywhere obvious.

## Proof of done

A database built from the repo alone: **52 tables, RLS 52/52, 1 policy**, structurally identical to production. That capability did not exist yesterday — and its absence is precisely what let the RLS drift sit unnoticed.

## State

`main` == `origin/main`. Tree clean, no unmerged branches. Production unchanged by this work (no application code touched). Prod Clerk still the #1 launch blocker. Next: service keys and production Clerk for Aug 1.

---

# Session writeup — 2026-07-21 (Clerk blocker, final)

Asked to fix the production-Clerk blocker. **I couldn't** — and the useful outcome was establishing precisely why, and replacing three sessions of contradictory notes with one measurement.

## What prod actually does

Measured, not recalled:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_test_…       ← development instance
GET https://vespor.app/dashboard   (browser headers)
  → 307 sincere-lab-40.clerk.accounts.dev/v1/client/handshake
        ?…&__clerk_hs_reason=dev-browser-missing
```

Every authenticated navigation leaves vespor.app for a dev-browser handshake on Clerk's domain.

## The two traps

**A bare `fetch()` returns 404 on `/dashboard`; a browser gets a 307.** Clerk's `auth.protect()` 404s non-document requests. My first probe used a plain `fetch()` and I nearly filed "the dashboard is 404ing in production" — which is exactly what a stored memory already claimed, from the same mistake. Re-ran with `Accept: text/html` + `Sec-Fetch-Dest: document` and got the real behaviour. **Probe auth with browser headers.** That memory is now corrected.

**The July blank sign-in was a broken CSP**, fixed Jul 14 — not the dev instance. The old runbook opened with that wrong premise, then contradicted itself in a correction block bolted to the top. Reading it left you less certain than before.

## The honest framing

Narrower than the folklore: **the dev instance works.** It renders, it signs users in. It is unacceptable for launch because production auth must not depend on a development-mode handshake through a third-party domain — plus the ~100-user cap and the "Development mode" badge. That is a real blocker, but it is not "auth is broken", and the difference matters when someone is deciding what to debug.

## What I could and couldn't do

Couldn't: create the production instance (Clerk Dashboard login) or add DNS records (registrar). No agent holds those.

Could, and did: rewrite `docs/CLERK_PRODUCTION_SETUP.md` as a runbook that starts from measured state and ends with verification curls — DNS records, `vercel env rm`/`add` commands, rollback to the dev keys, and an explicit who-can-do-what table so the next session doesn't rediscover the credential wall.

Three things the rewrite surfaces that the old doc didn't:

- **`CLERK_WEBHOOK_SECRET` must be rotated.** The production instance issues a *new* signing secret. Miss it and the Clerk webhook silently stops firing — new sign-ups never get a `User` row. Silent, and it would look like a database bug.
- **Dev and prod have separate user pools.** Every account re-registers, and `User.clerkId` rows won't match. ~9 test users, so decide whether to wipe.
- **The dev instance enforces MFA** — which is why past sessions had to use a Backend-API sign-in token to obtain a session at all. Production probably should *not* enforce it for a student product. That is a product decision that was hiding inside an infrastructure task.

Logged as RISK-14 with both silent-failure modes named.

## State

`696a354` on `main`, pushed. Prod unchanged (docs only). Prod Clerk remains the #1 blocker — now with a runbook instead of a rumour.

---

# Session writeup — 2026-07-21 (service keys, final)

Asked to do the remaining service keys: Stripe, Razorpay, WhatsApp, Resend, Sentry, PostHog. All six need accounts and approvals no agent can obtain — the same wall as Clerk. So the useful work was answering a different question: **when the keys do land, will anything actually work?**

That is the failure that normally bites. You paste keys in, nothing happens, and the integration turns out to have been three-quarters finished six sprints ago.

## The claim held

`CLAUDE.md` says the code for all of these is "built and guarded/no-op until keys land." Checked rather than trusted:

- **All four webhook routes verify signatures unconditionally and fail closed.** Telegram, WhatsApp, Stripe and Razorpay each reject 401/403 when the secret is missing or wrong, all constant-time, and — the thing I was actually looking for — there is no `if (configured && !verified)` bypass anywhere. A missing secret makes the bot look *dead*, not *open*. That is the right failure direction and it is deliberate in all four.
- **Both checkout routes handle half-configuration.** `STRIPE_SECRET_KEY` set but `STRIPE_PRICE_MONTHLY` missing returns `503 {"error":"No price configured for monthly"}`. I went looking for a crash there and didn't find one.

I expected to find a bug in the guards — specifically that `xConfigured()` checks only the credential and not the operational vars, so a half-configured service would sail past the guard and fail at runtime. That is true of the guards in isolation, but the call sites already handle it. Worth recording that the concern was real and the code had already answered it.

## What had actually drifted

Not the code — `.env.example`.

**Two vestigial entries read by nothing:** `STRIPE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`. Payments here are redirect-based hosted checkout — both routes return `{ url }` and the client does `window.location.href`. There is no client-side payment SDK, so a publishable key has nowhere to go. Anyone setting up billing would have gone looking for the component that consumes them, found nothing, and assumed the integration was incomplete. Removed, with a comment saying *why* they are absent, because a deletion alone would invite someone to add them back.

**Three vars the code reads that nobody documented:** `AI_TOKEN_BUDGET`, `DEEPSEEK_MODEL`, `NEXT_PUBLIC_VERCEL_ENV`. All set in Vercel, so production is fine — but a fresh clone would not know they exist. Added.

`.env.example` now matches what the code reads, verified programmatically in both directions. The entries that remain declared-but-unread are legitimate: Prisma's `DIRECT_URL`, the Clerk URL vars the SDK reads internally rather than through `process.env`, and build-time `SENTRY_AUTH_TOKEN`.

## The runbook, ordered by lead time

`docs/SERVICE_KEYS_RUNBOOK.md` sequences the six by **approval lead time rather than importance**, which inverts the obvious order:

- **WhatsApp** (Meta business verification) and **Razorpay** (KYC on an Indian entity) take *days*. Start them first.
- **Sentry** and **PostHog** are ten-minute jobs. Doing them first feels productive and buys nothing.

The most useful single finding for launch planning: `plan-actions.tsx` tries **Razorpay, then Stripe, then falls back to pricing**. So **either processor alone is a working configuration** — Razorpay's slow KYC does not block launching on Stripe. That changes what Aug 1 depends on.

Two traps documented: env changes need a redeploy (Vercel does not retro-apply them to a running build — the source of nearly every "I set the key and nothing happened"), and webhook secrets are per-endpoint, so recreating an endpoint silently invalidates the old one. Identical to the Clerk webhook-secret trap noted earlier today.

## State

`7b72321` on `main`, pushed. Lint + build green. Docs and `.env.example` only — no runtime change.

Everything remaining before Beta is now **external**: the Clerk production instance, Meta's review, Razorpay's KYC. The code side is finished and verified.
