# Web onboarding (Mint)

Date: 2026-12-04. Status: awaiting founder review.

## Goal

A new student signs in and reaches a workspace with their subjects, and
optionally a term, an attendance rule and a timetable. The web onboarding UI was
removed in commit d999e15; the API behind it, `POST /api/onboarding/complete`,
still exists. This rebuilds the UI only.

## Out of scope

Mode picker, grade scale, AI, file upload, payments, opening sign-up, and opening
`/onboarding` or `/workspace` in production (VAS-59). No schema change and no API
change.

Update, same day: main now serves `/workspace` to invited users in production
(PR 251). `/onboarding` stays retired there, so the workspace redirects to it in
development only.

## Flow

Route: `/onboarding`. A start screen offers two paths.

| Screen | Full | Quick | Fields |
| --- | --- | --- | --- |
| Start | yes | yes | Full setup or Quick setup |
| 1. About you | yes | yes | College (typed), stream (Engineering, Medical, Other), year 1-10, branch, batch. All optional |
| 2. How much can you miss? | yes | no | Attendance ring; 75, 80, 85 or No rule; semester number 1-20, start date, end date. Skippable |
| 3. Your subjects | yes | yes | Name required; code and credits optional. At least 1, at most 30 |
| 4. Timetable | yes, only if a term was entered | no | Per class: subject, day, start, end, room. At most 80. Skippable |
| Review | yes | yes | Summary of each section with Edit links, then Finish setup |

Step labels count only the screens the student will see ("Step 2 of 3").

The timetable is hidden without a term because classes saved with no term dates
get past attendance sessions back-filled. A student who skips it adds classes
later in Plan.

Skipping step 2 sends neither `term` nor `minAttendancePct`, so the stored
default applies. "No rule" sends `minAttendancePct: null`. The term name is
derived as "Semester N".

## Look

Mint, scoped to the onboarding screens: background `#eef7f2`, cards `#ffffff`,
accent `#36bf8a` with ink `#0d1f17` on it, text `#17201c`, muted `#54605a`,
border `#d8e6de`. Pill buttons and chips, 20px card radius, soft green shadow,
6px segmented progress bar. Where an existing site token already holds one of
these values, use the token. One column, usable from 320px wide. Light only.

## Code

All under `frontend/src/features/onboarding/`.

- `draft.ts`: the draft type, the list of visible steps for a draft, per-step
  validation, `toPayload(draft)`, and reading and writing the draft in
  `localStorage`. No React.
- `draft.test.ts`: unit tests for the above.
- `components/`: `onboarding-flow.tsx` (state and navigation) and one component
  per screen.
- `onboarding.css`: the Mint styles.

Route file: `frontend/src/app/onboarding/page.tsx`, `noindex`.

Outside the feature:

- `frontend/next.config.mjs`: `onboarding` leaves `RETIRED_APP_ROUTES` in
  development only, the same way `workspace` does.
- `/workspace` (not the preview): once subjects have loaded successfully and the
  list is empty, go to `/onboarding`. A failed load never redirects.
- Middleware is unchanged. `/onboarding` stays private and behind the launch
  gate.

## Data flow

Nothing is saved to the server until Finish setup, which sends one request with
`api()` from `features/workspace/use-workspace.ts`. On success the draft is
cleared and the student goes to `/workspace`.

`toPayload` trims text, omits empty optional fields (the body schema is strict),
and turns each class's subject reference into `subjectIndex` against the final
subject list. Removing a subject removes its classes. Skipping a step, or
switching to Quick, leaves its data out of the payload.

The API creates the term, subjects and classes only when the user has no
subjects, and always overwrites profile fields. So `/onboarding` checks
subjects first and sends a student who already has some to `/workspace`.

## Errors

- Invalid input: message beside the field; Continue does not advance. End date
  must follow start date, and class end must follow class start.
- Save fails: stay on Review, show the message, keep the draft, allow retry. A
  401 says the session expired.
- `localStorage` unavailable or holding an unreadable draft: start empty and
  keep working in memory.
- Double click on Finish: the button is disabled while the request runs.

## Testing

- Unit tests: visible steps for each path, validation limits, payload shape,
  subject removal, unreadable draft.
- `npm run lint`, `tsc --noEmit`, `npm run test -w frontend`, `npm run build`.
- Browser walkthrough of both paths against a local database
  (`npm run dev:local`). `.env.local` points at production, so it is not used.
