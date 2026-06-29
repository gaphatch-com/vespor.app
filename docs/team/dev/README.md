# Developer Toolkit & Team Working Agreement

**Shared routines, templates, and norms for everyone who writes code (Nisham, Affan, Ayham, Sarosh).**

> Your individual tasks live in your playbook ([`your team folder`](../)). *This* folder is how we all work **together** day-to-day — same rhythm, same git flow, same quality bar. Full stack/conventions reference: [`../../../AGENTS.md`](../../../AGENTS.md) and [`../../TEAM_OVERVIEW.md`](../../TEAM_OVERVIEW.md).

---

## What's in here
| File | What it's for |
|---|---|
| [`DAILY_ROUTINE.md`](./DAILY_ROUTINE.md) | Your day, hour by hour + each person's focus + weekly rhythm |
| [`GIT_WORKFLOW.md`](./GIT_WORKFLOW.md) | Branch → commit → PR → merge, step by step |
| [`PR_TEMPLATE.md`](./PR_TEMPLATE.md) | What every pull request must include |
| [`CODE_REVIEW_CHECKLIST.md`](./CODE_REVIEW_CHECKLIST.md) | What we check before merging |
| [`DEFINITION_OF_DONE.md`](./DEFINITION_OF_DONE.md) | When a task is *actually* done |

---

## Team Working Agreement (our norms — everyone follows these)

1. **`main` is always green and shippable.** Never push broken code to `main`; never push to `main` directly — use a PR.
2. **Small PRs, merged often.** If a PR is over ~400 lines, split it. Big merges are where bugs hide.
3. **Review within a day.** Nisham reviews PRs; if he's slow, ping him. Nobody stays blocked on review.
4. **Daily standup.** Each person posts *done / doing / blocked* every day. Say it the moment you're blocked — don't wait.
5. **Agree the API shape before building across layers.** Backend + frontend settle the request/response first, then build in parallel.
6. **Stay in scope.** If it's not in the PRD, pause and check with Nisham before building it.
7. **Never commit secrets.** Keys go in `.env.local` and Vercel — never in code.
8. **Be kind in reviews.** Review the code, not the person. Explain *why*, suggest the fix.
9. **Keep the build green locally before pushing:** `npm run lint` + `npm run build` must pass.
10. **Ask early.** Stuck for 30+ minutes? Ask. A 2-minute question beats a half-day lost.

---

*Scholr · Developer Toolkit · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
