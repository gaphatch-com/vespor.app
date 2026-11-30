# Vespor cloud handoff — 30 November 2026

This branch preserves the current MacBook working files for continuing development in Codex Cloud. It is an unfinished work snapshot, not a release. Do not merge or deploy merely to open it in the cloud.

## Provenance

- Repository: gaphatch-com/vespor.app (private).
- Source MacBook branch: `codex/stabilize-live-site`.
- Parent commit: `776e40c960e50a9d20175fdc702e177f5394d1dc`.
- Snapshot: 91 modified/new files, including the workspace redesign, auth pages, API security fixes, beta documentation and tests.
- MacBook checkout, active branch and staged state were preserved.
- Ignored credentials, `.env.local` files, dependencies, caches, database dumps and local app authentication were excluded.
- Changed/new files were checked with Gitleaks 8.30.1; no findings. The credential scan is not a functional test.

## Resume this work

1. Use a Codex Cloud environment with access to this private repository.
2. Check out `codex/macbook-cloud-handoff-2026-11-30-f95ba188`. Do not start from `main` when continuing these edits.
3. Read `AGENTS.md`, `CLAUDE.md`, this handoff, and the latest plans under `docs/superpowers/`. Their MacBook absolute build paths describe the local checkout; use the cloud checkout path instead.
4. Use Node.js 22 per `.nvmrc` and the root npm workspaces. Run `npm ci` and `npm run db:generate` from the repository root.
5. Run `npm run test -w frontend`, `npm run lint` and `npm run build`, then report the results before changing functionality. Earlier cloud checks were against `main`, not this snapshot.
6. Start a guarded no-key preview with `npm run dev`; inspect the actual command/output for the port. Use package-manager internet destinations plus `binaries.prisma.sh` for Prisma engine downloads.
7. Continue the existing unfinished workspace work using its plans. Do not migrate/reset/seed production databases or deploy as part of handoff.

## Accounts and tools

A different ChatGPT account needs its own GitHub connection and repository permission. This branch transfers code and project instructions; it does not transfer private Codex chat history, account access, global plugins, OAuth sessions or secrets. Configure development secrets through that account's cloud settings when needed. Do not copy MacBook auth files.

The existing environment was tested with Node 22.23.5. Some locked Firebase packages request Node >=24.12.0; report compatibility warnings and avoid silently changing package versions.
