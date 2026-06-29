# Developer Daily Routine

**Your day as a Scholr developer.** Same rhythm for everyone — adjust the times, keep the order.

> The aim each day: pull the latest, ship one or two small things, keep the build green, and never sit blocked in silence.

---

## ☀️ Start of day (first 20 min)
1. **Pull the latest** → `git checkout main && git pull` so you're working on current code.
2. **Check the board** → grab your next task (or continue yesterday's).
3. **Read the standup summary** → know what others are touching (avoid collisions).
4. **Post your standup line:** *yesterday / today / blocked?*
5. **Create your branch** for today's task → `git checkout -b feat/your-task` (see [`GIT_WORKFLOW.md`](./GIT_WORKFLOW.md)).

## 🧑‍💻 Deep work blocks (most of the day)
- Work in **focused blocks** (e.g. 90 min) on one task at a time.
- **Commit as you go** with clear messages.
- **Test your own change** before calling it done — run it locally on real/mock data.
- Stuck 30+ min? **Ask** in the team chat — don't burn a day.

## 🌙 End of day (last 20 min)
1. **Run the checks** → `npm run lint && npm run build` (must pass).
2. **Push your branch & open a PR** (use the [`PR_TEMPLATE.md`](./PR_TEMPLATE.md)) — even if it's not finished, draft PRs are fine.
3. **Update your board card** (Doing → Review / Done).
4. **Post any blocker** for tomorrow so Nisham can clear it overnight/first thing.

---

## Each person's daily focus
Same routine, different focus:

| Person | A typical day is mostly… |
|---|---|
| **Nisham** | Reviewing PRs, unblocking the team, architecture calls, and building the hard pieces (auth, billing, landing). Standup + board first. |
| **Affan** | Building UI screens against the agreed API shapes; wiring TanStack Query; mobile checks. |
| **Ayham** | Writing API routes + Prisma queries; making sure data is scoped to the right user (no leaks). |
| **Sarosh** | Infra/deploy health + the AI endpoints; watching AI cost/rate limits. |

---

## Weekly rhythm
| Day | Focus |
|---|---|
| **Monday** | Plan your week's tasks with Nisham; pick from the board |
| **Tue–Thu** | Build, review, merge — keep PRs small and flowing |
| **Friday** | Wrap up open PRs; quick demo of what you shipped; note next week |
| **End of sprint** | Adversarial review (`/code-review high` + `/security-review`) before any deploy |

---

## ✅ "Starting a task" checklist
- [ ] Pulled latest `main`
- [ ] Read the PRD/acceptance criteria for this task
- [ ] Agreed the API shape (if it spans frontend ↔ backend)
- [ ] Created a branch

## ✅ "Finishing a task" checklist
- [ ] Works on real (or mock) data, matches acceptance criteria
- [ ] `npm run lint` + `npm run build` pass
- [ ] No secrets committed; no hardcoded colors
- [ ] PR opened with description + how-to-test
- [ ] Board card moved to Review

---

*Scholr · Developer Daily Routine · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
