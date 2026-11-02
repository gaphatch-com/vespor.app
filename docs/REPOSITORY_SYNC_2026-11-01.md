# Repository integration and website audit - 2026-11-01

## Preserved work

The public website redesign and responsive audit are committed on
`codex/site-refresh-audit`. The original uncommitted state also remains in a
named Git stash as an additional recovery point. Generated Next output is ignored.
The homepage timetable section was removed at the user's request; the full widget
gallery and expandable FAQ cards remain.

## Pull request reconciliation

- #217: integrated minor/patch updates. Restored the locked Next 14.2.35 version
  alongside eslint-config-next 14.2.35. The upstream Next 16 bump and the grouped
  Next 16.4 update are incompatible with the current scripts/configuration and
  are not retained. React 18, Clerk 6 and TypeScript 5 remain in place. A root override
  prevents npm from hoisting a second Next 16 copy for peer dependencies.
  CI and .nvmrc use Node 22 to satisfy the updated Supabase SDK engine requirement.
- #196: integrated attendance clamping, civil-day digest boundaries and the
  user-scoped grade-scale API field. Kept retired dashboard/marks UI deleted.
  Maintenance scripts remain manual; no production data operations were run.
  University cleanup rechecks reference predicates when deleting candidates.
- #199: integrated server-side payment availability in the existing user API.
  Kept retired dashboard upgrade components and the obsolete second pricing
  route deleted. Public pricing continues to show Pro as unavailable at launch.
- #200: integrated verified-email Clerk relinking and the manual migration
  script. Preserved local-development bypass fences, webhook signatures and
  existing account-deletion behavior. Added tests for live-user refusal,
  lookup errors failing closed, and compare-and-swap races. No migration ran.
- #198: reconciled its history while preserving the newer, tested `on/off`
  gate and verified beta/admin allowlists. The superseded `false` gate and
  web-dashboard root redirect are not restored. Updated launch instructions.
- #197: integrated Dependabot major-version exclusions and historical planning
  notes. Preserved the current null public launch date; a past October target
  is not presented as an upcoming launch.
- #180, #182, #183: incompatible TypeScript 7 / ESLint 10 / Next ESLint 16
  upgrades. All have failed CI and require a separate stack migration decision.
  They are excluded from the integration.

## Design and interaction audit

- Features: CSS owns the sticky geometry from first paint, with normal flow
  on short/narrow screens and reduced motion. Removed competing transform
  layers and scroll-driven text dimming; retained restrained copy entrances
  and preview parallax. Phone previews fit narrow cards.
- Public pages: one main heading per page, including Features and Contact.
- Mobile navigation closes on selection, route changes, Escape and outside
  clicks. The header uses an opaque surface for readable scrolling.
- Waitlist: signup is first on mobile; retained both signup and confirmation
  states, privacy link and the existing guarded submission behavior.
- Entrance effects keep critical page copy visible. A no-script fallback
  reveals content that otherwise uses animated opacity.
- Footer: the title-case wordmark matches the logo font, stays decorative and
  dim, and has enough space for descenders. Copyright and description use Vespor.

## Validation

Final dependency install, unit tests, lint, frontend/backend type checks,
contract/token checks, Prisma validation and production build are recorded in
this chat and in the integration PR. Public route and responsive browser checks
use local data only. No production credentials, database migrations, Clerk user
migration, live checkout or email submission is part of this work.

Local validation on 2026-11-02: clean `npm ci` succeeded; all 169 frontend
unit tests and 7 token utility tests passed. ESLint, backend type-check,
100-endpoint API contract, token generation/contrast checks, Prisma validation,
and `npm run build` (including frontend type-check) passed. Generated token
files use LF so Windows checkout conversion cannot cause false stale failures.
GitHub CI additionally exercises migration drift against ephemeral PostgreSQL.
