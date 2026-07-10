# Risk Register

What could hurt the launch, how likely, how bad, and what we're doing about it. Review before each milestone.

**Likelihood / Impact:** 🟢 Low · 🟡 Med · 🔴 High
**Status:** 🔵 Watching · 🟠 Mitigating · ✅ Closed
_Last updated: 2026-07-10._

---

| ID | Risk | Like. | Impact | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|
| RISK-01 | **Slow approvals block Beta** — Razorpay KYC + WhatsApp (Meta) verification take weeks; Beta depends on both | 🔴 | 🔴 | **Start applications now** (Jul); code already built + guarded so it's just keys on arrival | Founder | 🟠 Mitigating |
| RISK-02 | **AI provider reliability** — free-tier Groq may throttle/queue under real load (NVIDIA already failed this way) | 🟡 | 🔴 | 45s timeout + graceful 502 + logging (DEC-009); provider-swappable client; upgrade tier or swap if it degrades (BUG-009) | Founder | 🔵 Watching |
| RISK-03 | **Clerk prod migration** — MVP ships on dev `pk_test` (≈100-user cap, "development" mode); prod instance needs custom-domain DNS | 🟡 | 🟡 | **Deferred to Beta** (DEC-011) — dev instance verified working (10/10 E2E); prod Clerk + `scholr.ed.co` before scaling. Downgraded: no longer MVP-blocking | Founder | 🔵 Watching |
| RISK-04 | **Timeline compression** — MVP Jul 6 is ~2 days out; launch-prep tasks remain | 🟡 | 🟡 | Protect scope (PRD is truth); cut polish before features; `LAUNCH_CHECKLIST.md` gates | Founder | 🔵 Watching |
| RISK-05 | **Bus factor** — founder is also lead dev; small team | 🟡 | 🟡 | In-repo `project-space/` tracking so state isn't in one head; clear per-area owners (`../TEAM.md`) | Founder | 🔵 Watching |
| RISK-06 | **Free-tier limits/costs at scale** — "unlimited AI" at ₹99 is the margin risk (`../FINANCIALS.md`) | 🟡 | 🟡 | Per-tier rate limits (3/day free); watch AI cost/user; revisit provider/tier post-Beta | Founder | 🔵 Watching |
| RISK-07 | **Data safety / RLS** — one user reading another's data (IDOR) | 🟢 | 🔴 | RLS on all 44 tables; every route scopes to `user.id`; security + code reviews clean (Jul 4) | Founder | ✅ Closed (re-check per feature) |
| RISK-08 | **Legal not final** — Privacy Policy + ToS are drafts (DPDP Act 2023) | 🟡 | 🟡 | Lawyer review before public launch; drafts in `../legal/` | Founder | 🔵 Watching |
| RISK-09 | **Two live deployments confusion** — resolved | 🟢 | 🟢 | Deprecated `frontend` Vercel project deleted (Jul 4); one canonical URL | Founder | ✅ Closed |
| RISK-10 | **No CodeQL scanning / no branch protection** — private repo plan doesn't include GitHub Advanced Security (code scanning) or branch protection rules; confirmed via API (403 on both) | 🟡 | 🟡 | gitleaks (secret scan) + `npm audit` (dependency scan) still run on every PR; CodeQL needs a paid plan upgrade or a public repo — revisit if/when budget allows | Founder | 🔵 Watching |

---

## How to add
Next `RISK-##`, the risk, likelihood + impact, the mitigation, an owner, and a status. Downgrade/close as mitigations land.
