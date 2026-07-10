# Git Workflow

**How we use Git so we never break `main` or step on each other.** Same flow for everyone.

> Rule #1: **never commit directly to `main`.** Every change goes through a branch and a pull request (PR).

---

## The flow (every task)

```bash
# 1. Start from the latest main
git checkout main
git pull

# 2. Create a branch for your task
git checkout -b feat/subjects-api

# 3. Do the work — commit as you go
git add .
git commit -m "Add GET and POST for subjects"

# 4. Push your branch
git push -u origin feat/subjects-api

# 5. Open a Pull Request on GitHub (use the PR template)
#    → Nisham reviews → merges → you delete the branch
```

---

## Branch names
Use a prefix + short description (lowercase, dashes):
- `feat/…` — a new feature → `feat/bunk-calculator`
- `fix/…` — a bug fix → `fix/attendance-percent`
- `chore/…` — setup/config → `chore/vercel-env`

## Commit messages
- Short, present tense, says **what** it does: *"Add subject create dialog"*, *"Fix duplicate attendance check"*.
- Commit small and often — one logical change per commit.

## Keep your branch fresh
If your branch is open a while, pull main into it so it doesn't drift:
```bash
git checkout main && git pull
git checkout feat/your-branch
git merge main        # resolve any conflicts, test, continue
```

## Golden rules
- **Small PRs.** Easier to review, fewer bugs. Split anything big.
- **Keep `main` green** — only merge code that builds and passes lint.
- **Never commit `.env.local` or any secret.** It's gitignored — keep it that way.
- **Pull `main` every morning** so you're not building on old code.
- **Delete your branch** after the PR merges (keeps things tidy).

## Handy commands
```bash
git status            # what's changed
git diff              # see your changes
git log --oneline -5  # recent history
git checkout -- file  # discard changes to a file (careful)
```

---

*Vespor · Git Workflow · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
