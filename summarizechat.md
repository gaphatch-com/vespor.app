# Session summary — iOS-parity features + design marathon → "Ember" (2026-07-14 → 2026-07-17)

> Next session: read `HANDOFF.md` top block first for current-state. This file =
> narrative + decisions. Everything committed to `main`, LIVE on prod
> (`main` == prod, deployed manually via `vercel deploy --prod` — auto-deploy
> still broken).

## TL;DR

Two big workstreams shipped:

1. **iOS-parity feature integration** (`docs/IOS_PARITY_REDESIGN_PLAN.md`
   Phases 1–4): 5 new Prisma models (StudySession, Module, Lesson, Formula,
   personal ClassSlot) + Flashcard SRS fields, applied to Supabase; 13 new
   userId-scoped API routes (SM-2 in `lib/srs.ts`); pages /focus /review
   /timetable /toolbox /planner; dashboard heatmap + mastery rings;
   subject-detail modules + KaTeX cheat-sheet; note checklists; AI chat
   entity-creation (confirm-before-create). Security review clean; code-review
   findings fixed.

2. **Design marathon — 5 full passes in ~3 days, settled on "Ember":**
   - "Warm Paper" (cream+serif+coral) → founder: "AI-generated"
   - "Control Room" (dark+teal+scanlines) → founder: "AI-generated, like small boy prompted"
   - "Quiet craft" (Linear-register light, ultramarine) → clean, not it
   - "Education-teal flat" (ui-ux-pro-max palette) → brief
   - **"Ember" — SETTLED**: dark default `#121009` warm near-black + original
     burnt-orange `hsl(14 68% 46%)` (recovered from git `a3bb7ad`), Space
     Grotesk + DM Sans, kinso.ai-register public site. Founder picked "premium
     restrained" + live bunk widget as hero mockup.

Then founder follow-ups (all live): kinso waitlist (single "What's your email?"
question, no stream/college grid), live signup counter base **9268**, big
"Join / 9,269 / others on the waitlist." stack in landing hero (live pulse +
10s poll + count-up), floating glass island header, /landing = no-redirect
preview URL, FAQ section + nav, hideable app sidebar (persisted), compact
launch countdowns under join surfaces, mobile overflow fixed (Playwright-
verified).

## Design rules that STICK (do not relearn hard way)

- Founder rejects AI-default clusters. `frontend-design` skill names 3:
  cream+serif+terracotta, dark+neon, broadsheet. Hit first two before Ember.
- **Ember standing rules** (also HANDOFF): sentence-case copy everywhere;
  uppercase micro-eyebrows only on landing-class pages; `.ember-glow` only 3
  places (landing hero, final CTA, dashboard verdict) — do not spread;
  decoration utilities (`tick-corners`/`scanlines`/`grid-field`/`cr-lamp`) are
  CSS no-ops, leave dead; `--secondary` = quiet action background, NEVER text
  accent (caused real invisible-text bug in LegalLayout).
- Token architecture = the asset. 3 of 5 repaints propagated ~80% via
  `globals.css` tokens. Keep semantic.
- Verify visually with Playwright at 375px (chromium via `npx playwright@1.49.1
  install chromium`). Read the PNG. In-app preview pane does NOT run page JS —
  never trust it for hydration/theme/Clerk.

## Latest state (2026-07-17 EOD)

HEAD `c3019f2`, deploy `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`, live vespor.app.
Landing + waitlist Playwright-verified at 375px + 1440px — both 0px overflow,
clean. Join stack + centered compact countdown on both; `JoinCta` number
pulses (reduced-motion gated) + 10s poll.

## Waitlist counter (how it works)

- `GET /api/waitlist` → `{count: WAITLIST_BASE + realCount}`, `WAITLIST_BASE=9268`
  in `frontend/src/app/api/waitlist/route.ts`. POST returns same as queue token.
- `components/landing/join-cta.tsx` = the "Join / N / others" stack (comma
  count-up, live pulse, 10s poll). Used in landing hero + waitlist hero.
- Google/Apple one-tap join = **deferred (DEC-023)**: dev Clerk allowlist
  locked to 2 emails, Apple OAuth unconfigured. Revisit at prod Clerk.

## Open blockers (unchanged)

- **Prod Clerk = #1 launch action.** `/dashboard` + `/onboarding` 404 on
  vespor.app for everyone until `pk_live` (founder dashboard steps in HANDOFF).
  Signed-in surfaces NEVER had founder visual pass in any of 5 designs.
- Vercel auto-deploy broken since org migration → every push needs manual
  `vercel deploy --prod` from repo root. CLI polling dies on flaky net
  (EPIPE/ETIMEDOUT); deployment usually completes — `vercel inspect <dpl_id>`
  before re-deploy.
- Pending keys: Stripe/Razorpay/Resend/Sentry/PostHog; Telegram bot token;
  DeepSeek key rotation (transcript exposure).

## Process notes

- **Session-end protocol now a standing memory rule** (`~/.claude/.../memory/
  session-end-docs-protocol.md`): at ~95% context or wrap-up, auto-run full
  docs sync (project-space trackers, workupdate.md, HANDOFF.md, this file),
  commit + push. No way to read context % — trigger on summarization event or
  long-session feel.
- Sub-agent fleet that worked: disjoint file batches, forbidden-list for shared
  files, tsc+lint per agent (never parallel `next build`), one consolidated
  build at end. During API-flaky windows agents die mid-run — resume via
  SendMessage (progress monotonic) or take over by hand after repeated deaths.
- Machine sometimes has runaway IDE processes pinning CPU → builds/tsc time
  out. Check `ps aux` before blaming code.
- `ui-ux-pro-max` skill installed globally (`~/.claude/skills/ui-ux-pro-max`);
  `--design-system` generator drove teal + Ember passes (colors overridden by
  founder brief where pinned).

## Kickoff for next session

Read `HANDOFF.md` top block. Likely next moves in order:
1. Prod Clerk migration (founder dashboard steps → agent swaps env vars,
   re-applies allowlist, deploys, verifies /dashboard 200).
2. Founder signed-in visual pass on Ember app surfaces; tune what reads off.
3. Payments/Resend keys when they land (code guarded, ready).
