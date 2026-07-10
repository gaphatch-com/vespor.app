# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/reset-tomorrow-workupdate.yml`). Pulls next steps from [`HANDOFF.md`](../HANDOFF.md) and [`docs/project-space/TASKS.md`](../docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](../workupdate.md).

---

## 2026-07-12 — Sunday

### Track B — External dashboards (manual, needs dashboard access)

| Priority | Task | Where | Notes |
|---|---|---|---|
| 🔴 | **Resend:** set up `mail.vespor.app` | Resend dashboard | `EMAIL_FROM` already points to `hello@vespor.app` — transactional email silently fails until this domain is verified |
| 🟡 | **Clerk:** rename app | Clerk dashboard | Fold into prod-Clerk + custom-domain migration |
| 🟡 | **Supabase:** rename display `scholr-beta`→`vespor-beta` | Supabase dashboard | Cosmetic |
| 🟡 | **Stripe/Razorpay:** name product "Vespor Student Pro" | Stripe + Razorpay dashboards | Not connected yet — zero migration cost |
| 🟡 | **WhatsApp Cloud API:** set Business display name to "Vespor" | Meta dashboard | Not connected yet |
| 🟢 | **GitHub:** optionally `gh repo rename devcnisham/scholr vespor` | GitHub | Changes clone URL in CI/docs |

### Deferred in-repo items

| Task | Notes |
|---|---|
| `scholr-files` Supabase storage bucket rename | Needs actual bucket migration, not text edit |
| `"service":"scholr-backend"` in health-check | Cosmetic, harmless |
| `@scholr/*` self-comments in database/index.ts + ai/src/index.ts | Harmless |
| Waitlist CSV export filename (`scholr-waitlist-*.csv`) | Trivial |

### Routine

| Task | Notes |
|---|---|
| `docs/project-space/` tracker sync | Run docs-tracker subagent before session end |
| `HANDOFF.md` update | Keep HEAD ref + state current |
| `workupdate.md` / `updates/todayworkupdate.md` / `updates/yesterdayworkupdate.md` | Log every change same session |

---

_This file is auto-reset daily at 00:00 IST. Update the template in `.github/workflows/reset-tomorrow-workupdate.yml` to change what regenerates._
