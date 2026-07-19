# Today's Work Update

**Only today's work** — this file holds just the current day's log and is wiped clean automatically at **00:00 IST** every day (see `.github/workflows/reset-today-workupdate.yml`). For the complete, permanent, date-ordered history across the whole project, see [`workupdate.md`](./workupdate.md) — that file is untouched by this reset and keeps growing forever.

---

## 2026-07-19 — Sunday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| — | Removed | **Reverted to Ember** — undid the B&W repaint + kinso landing + peach count; restored all touched files to the `theme-ember-v1` snapshot. Ember dark-orange live again (verified on prod). Mobile button one-row fix preserved | 11 files | Founder: "let it be the old ember". See DEC-025 | `7b16d90` |
| — | Changed | (reverted) kinso-style landing — light off-white + peach→blue pastel wash + peach waitlist count, scoped to the landing | `marketing-page.tsx`, `join-cta.tsx`, `globals.css` | Founder tried a kinso look, then reverted | `44f3b58`, `0573440` |
| — | Changed | (reverted) **Monochrome repaint — black & white only.** Ember dark-orange identity → pure grayscale (saturation 0 on every token); status colours become lightness-separated greys. Swept the heatmap ramp, subject-colour picker + seed, ember-glow/grid/shadow literals, theme-color meta + manifest + confetti. Ember preserved via git tag `theme-ember-v1` + `theme-ember.backup.css`. Live on vespor.app, verified 0 chromatic elements | `frontend/src/app/globals.css` + 7 files | Founder direction: switch identity to B&W. See DEC-024 | `fe544d5` |
| — | Fixed | Hero "Join the waitlist" + "I already have an account" share one row on mobile (were stacked); labels wrap, not truncate | `components/landing/marketing-page.tsx` | Founder request; covers `/` and `/landing` | `6a6be72` |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
