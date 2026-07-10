# Contributing to Vespor

Thanks for working on Vespor. This guide keeps the codebase consistent and the
history clean. For the full working context, read [`CLAUDE.md`](./CLAUDE.md).

## Build location

> ⚠️ Build from **`/Users/nishhaamm/projects/vespor`** (local SSD), **never** from the
> SMB share — npm/Next.js time out and corrupt `node_modules` over that mount.

## Getting set up

```bash
npm install
cp .env.example .env.local   # fill in keys as each sprint needs them
npm run dev
```

## Workflow

1. **Branch** off `main` — `feat/…`, `fix/…`, `chore/…`, or `docs/…`.
2. Make your change, keeping commits focused.
3. Run the checks below.
4. Open a PR using the template; link the sprint/day or issue.
5. CI (lint + type-check + build) must be green before merge.

## Before you push

```bash
npm run format   # prettier --write .
npm run lint     # must pass
npm run build    # must pass (also type-checks)
```

## Code style

- **Prettier** — no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **Design tokens (MD3)** — use semantic Tailwind classes mapped to CSS vars
  (`bg-primary`, `bg-surface`, `text-muted-foreground`, …). **Never hardcode hex.**
- **Fonts** — `font-display` (Manrope) for headings/numbers; `font-sans` (Inter) for body.
- **shadcn/ui** — add components with `npx shadcn@2 add <name>`. Restyle by changing
  tokens in `globals.css`, **not** by editing files in `src/components/ui`.
- **Secrets** — never commit `.env*.local`. Add new keys to `.env.example` (no values).

## Commit messages

Use a clear prefix: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.
Sprint work may use the `D<day>:` convention (e.g. `D2: Prisma schema`).

## Quality gates

At the end of every sprint and before a production deploy, run the Adversarial Review:
`/code-review high|ultra` + `/security-review`. Keep [`docs/BUILD_PLAN.md`](./docs/BUILD_PLAN.md)
updated as days/tasks complete.
