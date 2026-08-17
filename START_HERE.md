# 👋 START HERE

Welcome to **Vespor** — the academic second brain for college students.

## New to the team? Do this:
**→ Open [`docs/ONBOARDING.md`](./docs/archive/ONBOARDING.md)** and follow the steps.

It walks you from *accepting the GitHub invite* → setup → running the app → **finding your folder** → your first pull request. ~30–45 minutes.

## The 30-second version
```bash
# after you've accepted the repo invite:
git clone https://github.com/devcnisham/scholr.git
cd scholr
npm install                         # installs all workspaces
cp frontend/.env.example frontend/.env.local     # then ask Nisham for the keys
cp database/.env.example database/.env.local
npm run dev                         # → http://localhost:3000
```

## Where things are (monorepo)
| Folder | Area | Owner |
|---|---|---|
| [`frontend/`](./frontend/README.md) | 🎨 Next.js app (UI) | Affan |
| [`backend/`](./backend/README.md) | 🔌 API server | Nisham |
| [`database/`](./database/README.md) | 🗄️ Prisma + schema | Nisham |
| [`ai/`](./ai/README.md) | 🤖 AI logic | Nisham |
| [`cloud/`](./cloud/README.md) | ☁️ Infra/deploy | Nisham |
| [`docs/`](./docs/README.md) | 📚 All documentation | everyone |

## Your guides
- **Your tasks & role:** `docs/team/<your-name>/` (e.g. [`docs/team/affan/`](./docs/team/affan/README.md))
- **The big picture:** [`docs/TEAM_KICKOFF.md`](./docs/TEAM_KICKOFF.md)
- **Who works where:** [`docs/CODEBASE_MAP.md`](./docs/CODEBASE_MAP.md)
- **How we work (git, PRs, daily routine):** [`docs/team/dev/`](./docs/team/dev/README.md)

Questions? Ask in the team chat. Let's build. 🚀
