# Scholr — Financial Model & Unit Economics

**Pricing, the AI-cost question, unit economics, and a directional 12-month view.**
Studio: Gaphatch (digital venture studio of Tuenx Technologies Pvt. Ltd.) · Prepared June 2026

> ⚠️ **Read this first.** Every number here is **illustrative and assumption-based**, built to show the *shape* of the economics and the key levers — **not** a validated forecast. AI API prices, conversion, and CAC must be confirmed with live data before any of this goes into a fundraising deck. Assumptions are labeled throughout. Currency: ₹ with ~$1 = ₹84 *(approx.)*.

---

## 1. The headline question: can "unlimited AI" survive a ₹99 price?

**₹99/month ≈ $1.18.** That is the entire monthly revenue from a Pro user. AI calls cost real money, so "unlimited AI" is the single biggest margin risk in the model. This section confronts it directly.

### Illustrative cost per AI action *(verify live API rates)*
Assume study-tool generations run on a **small, cheap model** (e.g., Claude Haiku-class) rather than a frontier model, with short prompts:

| Action | Rough tokens (in/out) | Illustrative cost |
|---|---|---|
| Flashcard deck (10 cards) | ~1.5K / ~1.5K | ~₹0.4–1.5 |
| Quiz (10 MCQs) | ~1.5K / ~2K | ~₹0.5–2.0 |
| Concept explanation | ~0.5K / ~1K | ~₹0.3–1.0 |
| WhatsApp "ask AI" reply | ~0.3K / ~0.5K | ~₹0.2–0.6 |

*(Ranges are deliberately wide and model-dependent. Embeddings for search are cheap; transcription/OCR — Phase 2 — are pricier and gated to Pro.)*

### The risk, made concrete
If a heavy Pro user runs, say, **150 AI actions/month**, AI cost could land in the **₹60–200+** range — i.e., it can **meet or exceed the ₹99 revenue** for the heaviest users. Truly uncapped AI is therefore **not safe** without controls.

### How we keep Pro gross-margin positive
1. **"Unlimited" = generous fair-use, not literally infinite.** A high soft cap (e.g., a large daily/monthly allowance) covers ~99% of real usage while protecting against abuse. Free tier stays hard-capped (3/day).
2. **Cheapest viable model per task** — small models for flashcards/quizzes/explanations; reserve frontier models only where quality demands it.
3. **Prompt caching + batching** to cut repeat-context cost.
4. **Cost monitoring per user** (the schema already logs `ai_usage_logs`) → detect and rate-limit outliers.
5. **Annual plan (₹799/yr)** improves cash flow and LTV and pulls users toward committed, predictable usage.

> **Bottom line:** the ₹99 price works **only with disciplined AI cost control.** With it, Pro is gross-margin positive on typical usage; without it, heavy users are loss-making. This is a *managed* risk, and the controls are designed in.

---

## 2. Revenue model

| Plan | Price | Notes |
|---|---|---|
| **Free** | ₹0 | Acquisition engine; AI hard-capped (3/day); 1 GB |
| **Student Pro — monthly** | ₹99/mo | Unlimited (fair-use) AI, WhatsApp bot, 10 GB |
| **Student Pro — annual** | ₹799/yr | Saves 33% vs monthly; better cash flow + LTV |
| **Teacher mode** *(Phase 2)* | TBD | Future revenue line |
| **Institution mode** *(Phase 3)* | TBD (B2B2C) | Future revenue line; potential largest ACV |

**Effective revenue/Pro user/month:** ~₹99 (monthly) or ~₹67 (annual, ₹799÷12). Blended depends on plan mix.

---

## 3. Illustrative unit economics *(assumptions — validate)*

| Metric | Illustrative value | Assumption |
|---|---|---|
| Pro price (blended) | ~₹85/mo | mix of monthly + annual |
| Variable cost / Pro / mo (AI + storage + payment fees) | ~₹25–40 | with AI controls in §1; Razorpay/Stripe fees ~2–3% |
| **Gross margin / Pro** | **~55–70%** | the target band these controls protect |
| Free→Pro conversion | 10% | PRD launch target |
| Cost / free user / mo | near-zero | AI hard-capped; minimal storage |
| CAC (community/ambassador-led) | low | bottom-up, organic-first GTM (see [`GO_TO_MARKET.md`](./GO_TO_MARKET.md)) |
| Expected user lifetime | TBD | needs real retention data |
| **LTV** | derive once churn known | LTV = (ARPU × gross-margin%) ÷ churn |

> LTV:CAC is the number investors care about most. We can't credibly state it until we have **real conversion, churn, and CAC** from the beachhead colleges. The model is structured so those three inputs slot straight in.

---

## 4. Directional 12-month illustration *(NOT a forecast)*

Purely to show *shape* — every figure is a placeholder pending real funnel data:

| Stage | Total users | Pro (~10%) | Approx. MRR (~₹85/Pro) |
|---|---|---|---|
| Launch month | 500 | ~50 | ~₹4,250 |
| +3 months | 2,000 | ~200 | ~₹17,000 |
| +6 months | 5,000 | ~500 | ~₹42,500 |
| +12 months | 20,000 | ~2,000 | ~₹170,000 |

**Reality check:** at a ₹99 consumer price, **early MRR is small** — this is a *volume* game where the economics matter at scale, and where **teacher/institution tiers** (higher ACV) become the path to meaningful revenue. The consumer base is the wedge and the moat; B2B2C is the monetization lever. Frame the raise around *reaching scale*, not near-term consumer MRR.

---

## 5. Cost structure (pre-launch / lean)

| Category | Notes |
|---|---|
| **Infrastructure** | Supabase, Vercel — usage-based, low at small scale; many free tiers |
| **AI APIs** | The key variable cost; controlled per §1; near-zero for free users |
| **Payments** | Razorpay/Stripe ~2–3% per transaction |
| **Messaging** | WhatsApp Cloud API conversation-based pricing; Resend email |
| **Monitoring** | PostHog, Sentry — free/low tiers early |
| **People** | Largest real cost (team) — fill in actuals |
| **GTM** | Ambassador incentives + small content/paid-test budget |

At pre-launch the burn is dominated by **people**, not infra/AI, since free-tier AI is capped and infra rides free tiers.

---

## 6. The levers that decide whether the model works

1. **AI cost discipline** (§1) — the make-or-break variable on consumer margin.
2. **Free→Pro conversion** — every point above 10% materially changes the model.
3. **Retention / churn** — directly sets LTV; the North Star (Weekly Active Subjects) is the leading indicator.
4. **CAC** — kept low by the organic, community-led GTM; paid is validation-only.
5. **Plan mix** — annual improves cash flow and reduces churn.
6. **B2B2C timing** — teacher/institution tiers are the route to revenue that a ₹99 consumer price alone can't reach.

---

## 7. What I need from you to make this real

> Replace the illustrative figures with actuals:
- **Verified current AI API prices** for the exact models you'll use (and target actions/user/month).
- **Real conversion + churn** from the first beachhead colleges.
- **Actual CAC** from early ambassador/paid tests.
- **Team cost** (salaries/stipends) and any fixed monthly costs.
- **Fundraise size + runway target**, so we can back into the burn and milestones.

Give me these and I'll turn this into a defensible model instead of an illustrative one.

---

*Scholr · Financial Model & Unit Economics (illustrative) · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
