# Today's Work Update

**Only today's work** — this file holds just the current day's log and is wiped clean automatically at **00:00 IST** every day (see `.github/workflows/reset-today-workupdate.yml`). For the complete, permanent, date-ordered history across the whole project, see [`workupdate.md`](./workupdate.md) — that file is untouched by this reset and keeps growing forever.

---

## 2026-07-20 — Monday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| — | Added | **Integrated "Vespor Landing v2"** (founder's Claude Design project, via DesignSync MCP) + **font rebrand app-wide** (Bricolage Grotesque + Instrument Serif italic + Hanken Grotesk + JetBrains Mono). Landing rebuilt to the design; `.v2-landing` scoped palette (#12100d / #e87a45 / gold) | `layout.tsx`, `marketing-page.tsx`, `globals.css`, +new `countdown-mono.tsx`/`waitlist-count.tsx` | Founder built the design, wanted it integrated; new type = brand. DEC-026 | `f7b8c88` |
| — | Changed | **Matched the updated design file** — wide 2-column bunk calculator (new `BunkCalculatorWide`, live) + 3-tier pricing (Free/Student Pro/Squad; Squad display-only). **Unified public site to v2** (pricing/features/about/news/contact/waitlist/legal wrapped in `.v2-landing`); removed dead ThemeToggle | `bunk-calculator-wide.tsx`, `marketing-page.tsx`, 6 public pages, `legal-layout.tsx`, `site-header.tsx` | "same how it is in this file" + unify public site | `e6264aa` |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
