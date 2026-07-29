# Roadmap

The timeline at a glance — phases, milestones, and what ships when. Scope detail lives in the PRDs (`../Vespor_PRD_BetaV1.md` + Sprint PRDs) and the original `../vespor_roadmaps.md`; this is the PM view.

_Last updated: 2026-07-28._

---

## Milestones

| Milestone | Date | What it means |
|---|---|---|
| 🏁 **MVP** | **2026-07-06** | Investor-ready core, **Engineering** mode. Live URL, real auth/DB/AI, core flows working. |
| 🚀 **Beta V1** | **2026-08-01** | Full product. **Engineering + Medical** modes, community, monitoring. **19 of 22 feature areas ship** — see `VERSION_CHECKLIST.md` §11. Out: billing, the chat bots, the mobile apps. |
| 🪄 **v1.1** | post-launch | What Aug 1 could not include because it depends on someone else's approval: **WhatsApp + Telegram bots** (DEC-041), **billing** (Stripe/Razorpay keys), **mobile apps in the stores**. GitHub milestone `v1.1 — Post-Launch Features` (#132, #136–#142). |
| 🌱 Phase 2+ | post-Beta | Growth features (below), driven by real metrics + feedback. |

## Timeline

```
Jun 26 ─────────── Jul 6 ──────────────────── Aug 1 ───────────▶ Phase 2+
  Sprint 1–5        MVP                         Beta V1            growth
  (foundation)   (Engineering)          (Engineering + Medical)
```

## Now → MVP (2026-07-06)

**Status: app live on https://vespor.app; all features built, rebrand complete.**
- ✅ All MVP features built + deployed · streams shipped · AI live (DeepSeek) · admin hardened
- ✅ Live on **vespor.app** (custom domain live, DNS + SSL) · 10/10 E2E · AI on DeepSeek
- ✅ **Vespor rebrand complete** — all 7 phases landed on main
- ✅ **v1-rethink port live** (Jul 27) — marks & GPA (`/marks`), session-backed attendance, digest v2 (`/digest`), ⌘K search; schema at 59 tables on a migration history
- ↪ Production Clerk **moved to Beta** — the `vespor.ed.co` custom domain plan was dropped 2026-07-14 (`vespor.app` is enough)
- ⬜ Demo video + one-pager
- ⬜ Waitlist-vs-open-signup launch decision — note this is **two switches**, not one: the `ADMIN_EMAILS` launch gate (#158) *and* `NEXT_PUBLIC_WAITLIST_MODE`. See RISK-18.
→ See [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) for the go/no-go gates.

## MVP → Beta V1 (2026-08-01)

Everything in MVP **plus**:
- **Medical mode** content polish (streams infra already shipped)
- **Community library** (shipped) · **Razorpay** (India/UPI) · **Resend** emails · **Sentry + PostHog**
- ↪ **WhatsApp + Telegram bots moved to v1.1** (DEC-041, 2026-07-28) — code-complete, returning 503, blocked on Meta verification and a public Telegram webhook. The public site was corrected so neither is advertised as shipped (BUG-043)
- ⚠️ **Start now — slow approvals:** Razorpay (KYC) and, for v1.1, WhatsApp (Meta Business verification)
- Perf pass (Lighthouse ≥ 85) · cross-browser QA
- Pick beachhead college/city (founder decision)
- ✅ **Deployed 2026-07-28** (`c4f4c14`) — the 9-step onboarding that provisions the account (#156, `8ecb48e`) is live. ⚠️ `main` has since moved past it: `2431b8c` (marketing copy) and the doc commits are **not** deployed
- ⬜ **Walk the launch checklist on production** — `VERSION_CHECKLIST.md`, ~74 boxes; untickable until the launch gate lifts (#158)

## Phase 2+ (post-Beta, schema already supports)

Lecture recording + Whisper · PYQ intelligence · screenshot OCR · AI tutor/RAG · **Commerce** mode (un-reserve) · Teacher mode · Institution mode · gamification. _(The Telegram bot is no longer here — it is built and sits in **v1.1**, waiting on a token and a webhook.)_

**v2 feature list (Sike, 2026-07-28)** — new backlog rows FEAT-107–117 in `FEATURES.md`: expenses tracker, smart schedule optimizer, peer-to-peer note sharing, class group chat/forum, friend streak comparison, internship/placement tracker, resume builder, skills/certifications log, per-subject resource links, library due-date tracker, custom dashboard layout. Of the 15 items on the original list, "AI study assistant" and "badges/points/leaderboard" already had backlog rows (FEAT-103, FEAT-106); "flashcards/spaced repetition" and "revision planner" are **already shipped in v1** (FEAT-034, Planner) — flagged in `FEATURES.md` for confirmation. None of this is scheduled; it sits behind v1.1 and needs prioritization once Beta usage data comes in.

## Strategy anchors (founder decisions, 2026-07-03)

- **India-only** at launch (₹ pricing, Razorpay/UPI, WhatsApp, bunk calculator).
- **Modes:** Engineering (MVP) + Medical (Beta); **Commerce deferred** post-Beta.
- **GTM:** bottom-up, campus-clustered — win a few colleges completely, then repeat (see `../GO_TO_MARKET.md`).
- Positioning: _"academic second brain for Indian engineering students"_ (MVP); both modes at Beta.
