# Onboarding — Start Here (Get Set Up & Working)

**New to the team? Follow these steps in order.** By the end you'll have the project running on your computer and know exactly what to work on. Takes ~30–45 minutes.

> Stuck on any step? Ask in the team chat — don't stay blocked.

---

## Step 1 — Accept the GitHub repo invite
You've been sent an invitation to the private repo (**`devcnisham/scholr`**). To accept:
1. Check the **email** from GitHub (subject: "… invited you to … scholr") → click **"View invitation" → "Accept invitation."**
2. Or go to **https://github.com/devcnisham/scholr** while logged in → click **Accept**.
3. Once accepted, you can see and clone the code. *(If you don't see it, tell Nisham to re-send the invite to your GitHub username/email.)*

## Step 2 — Install the tools (one-time)
Install these on your computer:
- **Node.js 20+** → https://nodejs.org (this also installs `npm`)
- **Git** → https://git-scm.com
- **VS Code** (recommended editor) → https://code.visualstudio.com
- A **GitHub account** (you have one if you accepted the invite)

Check they work — open a terminal and run:
```bash
node -v      # should print v20 or higher
git --version
```

## Step 3 — Get the code (clone the repo)
In a terminal, go to where you keep projects and run:
```bash
git clone https://github.com/devcnisham/scholr.git
cd scholr
```

## Step 4 — Install dependencies
```bash
npm install
```
Scholr is a **monorepo**, so this one command (run at the root) installs **all** the workspaces — `frontend`, `backend`, `database`, and `ai` — together. Takes a couple of minutes.

## Step 5 — Set up your environment keys
Secret keys live in `.env.local` files (never shared publicly, never committed). In the monorepo there are two — one for the app, one for the database:
```bash
cp frontend/.env.example frontend/.env.local
cp database/.env.example database/.env.local
```
Then **ask Nisham or Sarosh for the values** to paste in. *(The app still runs without all keys — clients are guarded — so you can start on UI even before every key is in.)*

## Step 6 — Run the app
```bash
npm run dev
```
Open **http://localhost:3000** in Chrome — you should see Scholr running. 🎉

## Step 7 — Find your area
Open the **[Codebase Map](./CODEBASE_MAP.md)** to see which folders are yours:
| You | Your area | Your workspace folder |
|---|---|---|
| **Nisham** | Full-stack + lead | all workspaces (architecture, auth, billing, landing, reviews) |
| **Affan** | Frontend | **`frontend/`** |
| **Ayham** | Backend & database | **`backend/`** + **`database/`** *(API routes are in `frontend/src/app/api/` for now — migrating to `backend/`)* |
| **Sarosh** | AI & cloud | **`ai/`** + Supabase/Vercel (cloud) |

Then read **your folder** in `docs/team/<your-name>/`:
- `README.md` — your role & what to do
- `TASKS.md` — your task list
- `CHEATSHEET.md` — your commands & patterns
- `NOTES.md` — your scratchpad

### 🎯 Your quick start (find this is *you*)
- **Affan (frontend):** run `npm run dev` → work in **`frontend/src/components/`** and **`frontend/src/app/`**. Tasks: `docs/team/affan/TASKS.md`.
- **Ayham (backend & database):** run `npm run dev:api` (backend) and `npm run db:studio` (database) → work in **`backend/src/`**, **`database/prisma/`**, and the API routes in **`frontend/src/app/api/`**. Tasks: `docs/team/ayham/TASKS.md`.
- **Sarosh (AI & cloud):** **do the M0 cloud setup first** (Supabase + Vercel — see [`cloud/README.md`](../cloud/README.md)); AI logic goes in **`ai/src/`**. Tasks: `docs/team/sarosh/TASKS.md`.
- **Nisham (full-stack + lead):** work anywhere across the workspaces; set up the board and review PRs. Tasks: `docs/team/nisham/TASKS.md`.
- **Sumayya (operations):** no code setup — go straight to [`docs/team/sumayya/`](./team/sumayya/README.md) and your [toolkit](./team/sumayya/TOOLKIT.md).

## Step 8 — Do your first task (the workflow)
1. Pull the latest: `git checkout main && git pull`
2. Make a branch: `git checkout -b feat/your-task`
3. Build your change in **your** folder.
4. Check it: `npm run lint && npm run build` (both must pass).
5. Commit + push:
   ```bash
   git add .
   git commit -m "Short description of what you did"
   git push -u origin feat/your-task
   ```
6. Open a **Pull Request** on GitHub (fill the template) → Nisham reviews → merges.

> Full git steps: [`team/dev/GIT_WORKFLOW.md`](./team/dev/GIT_WORKFLOW.md). Daily routine: [`team/dev/DAILY_ROUTINE.md`](./team/dev/DAILY_ROUTINE.md).
> *(Sumayya — your setup is different: see [`team/sumayya/`](./team/sumayya/README.md) and your toolkit instead.)*

---

## Daily rhythm (once you're set up)
- **Morning:** pull `main`, check the board, post your standup line (done / doing / blocked).
- **Day:** work one small task at a time; ask early if stuck.
- **End of day:** push your branch / open a PR; update your board card; flag any blocker.

## The golden rules
- **Never push to `main`** — always a branch + PR.
- **Keep the build green** — lint + build pass before you push.
- **Never commit secrets** — keys go in `.env.local` only.
- **Stay in your area**; agree API shapes with the other side before building.
- **Ask early** — a 2-minute question beats a half-day stuck.

## Who to ask
- Anything blocking you / access / keys → **Nisham**
- Database or API question → **Ayham**
- AI or deployment/cloud → **Sarosh**
- UI/component question → **Affan**
- Testing, bugs, tracking → **Sumayya**

Welcome to the team — let's build Scholr. 🚀

---

*Scholr · Onboarding · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
