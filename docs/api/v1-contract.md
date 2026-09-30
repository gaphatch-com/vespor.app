# Vespor API v1 contract

The endpoints the native iOS and Android apps may rely on. Source of truth for
request and response shapes is each route's Zod schema under
`frontend/src/app/api/<path>/route.ts`; this document lists which endpoints are
part of the contract, and the conventions and error codes that apply to all of
them. `scripts/api-contract-check.mjs` (run in CI) fails when a listed endpoint
or method no longer exists. It does not check request or response bodies.

## Conventions

- **Base URL:** `https://vespor.app`. All paths below are relative to it.
- **Auth:** `Authorization: Bearer <Clerk session JWT>`. No cookies. A 401 means
  refresh the token once and retry.
- **Bodies:** JSON, strict (unknown fields are rejected with 400).
- **Idempotency:** `POST /api/tasks`, `/api/notes`, `/api/attendance`,
  `/api/class-slots`, `/api/schedule`, `/api/habits`, `/api/assessments` and
  `/api/study-sessions` accept `Idempotency-Key: <8-128 chars of A-Za-z0-9_->`. A retry with the same
  key returns the first result with header `Idempotent-Replay: true`. Keys expire
  after 24 hours. Only 2xx results are stored.
- **Dates:** `YYYY-MM-DD` for calendar dates; ISO 8601 UTC for instants.
- **Deep links** used in push payloads: `vespor://today`, `vespor://task/{id}`,
  `vespor://subject/{id}`.

## Error codes

| Status | Body | Meaning |
|---|---|---|
| 400 | `{"error": "..."}` | Invalid body |
| 401 | `{"error": "Unauthorized"}` | Missing or invalid token |
| 403 | `{"error": "launch_gate"}` | Signed in but not yet allowed while the launch gate is on |
| 403 | `{"error": "pro_required"}` | Student Pro feature |
| 409 | `{"error": "request_in_progress"}` | Same idempotency key still running; retry after `Retry-After` |
| 422 | `{"error": "idempotency_key_reused"}` | Key already used for a different operation |
| 429 | `{"error": "..."}` | Rate limited; honor `Retry-After` |
| 503 | `{"error": "Service not configured"}` | Optional service not set up |

## New in Phase 2

### POST /api/push-tokens
Body `{ "token": string (20-4096), "platform": "ios" | "android" }`. Registers or
refreshes this device; a token seen under another user is rebound to the caller.
At most 10 tokens per user (oldest pruned). Response `200 {"ok": true}`.

### DELETE /api/push-tokens
Body `{ "token": string }`. Call on sign-out. Removes only the caller's token.
Response `200 {"ok": true}`.

### GET /api/widget/today
Returns `{ date, nextClass, classes[], margins[], tasks[] }`:
- `classes[]`: `{ id, startTime, endTime, subject, subjectId, room }` (cancelled excluded; `id` is the class slot)
- `margins[]`: up to 3 of `{ subject, sentence, state }`, state one of
  `safe | caution | critical | none`
- `tasks[]`: up to 5 of `{ id, title, dueAt, overdue }`, overdue or due within 24 h

Sends `ETag`; send `If-None-Match` to receive `304` when unchanged.

### POST /api/ai/study-plan
Student Pro. Body `{ subjectIds: string[], examDates: { subjectId, date }[],
hoursPerDay: 1-12, startDate?: "YYYY-MM-DD" }`. Exams must fall between the start
date and 28 days after it. Response `{ blocks: ScheduleBlock[], dropped: number }`.
Errors: `403 pro_required`, `400 start_in_past | exam_subject_not_selected |
exam_out_of_range`, `404 Subject not found`, `429` daily AI cap, `502` generation
failed.

### DELETE /api/user/me
Body `{ "confirm": "DELETE" }`. Deletes the account and all data. Response
`200 {"ok": true, "activeSubscription": boolean}`. Errors: `400 confirm_required`,
`500 storage_cleanup_failed` (nothing deleted, safe to retry),
`500 identity_delete_failed` (data deleted; sign in again and retry to finish).

## Endpoints

Rows in this table are machine-checked. Notes are informational.

| Method | Path | Notes |
|---|---|---|
| GET | /api/user/me | Profile, plan, subscription |
| PATCH | /api/user/me | Update stream |
| DELETE | /api/user/me | Account deletion (above) |
| POST | /api/onboarding/complete | Provisions the account in one transaction |
| GET | /api/universities | Public list |
| GET | /api/subjects | |
| POST | /api/subjects | |
| GET | /api/subjects/{id} | |
| PUT | /api/subjects/{id} | |
| DELETE | /api/subjects/{id} | |
| GET | /api/semesters | |
| POST | /api/semesters | |
| GET | /api/modules | |
| POST | /api/modules | |
| PATCH | /api/modules/{id} | |
| DELETE | /api/modules/{id} | |
| POST | /api/lessons | |
| PATCH | /api/lessons/{id} | |
| DELETE | /api/lessons/{id} | |
| GET | /api/class-slots | Timetable |
| POST | /api/class-slots | Idempotency-Key supported |
| PATCH | /api/class-slots/{id} | |
| DELETE | /api/class-slots/{id} | |
| GET | /api/attendance | |
| POST | /api/attendance | Idempotency-Key supported |
| PATCH | /api/attendance/{id} | |
| DELETE | /api/attendance/{id} | |
| GET | /api/attendance/day | |
| GET | /api/attendance/summary | |
| GET | /api/attendance/unmarked | Catch-up list |
| POST | /api/attendance/settings | |
| GET | /api/marks | |
| POST | /api/marks/import | |
| POST | /api/marks/import/commit | |
| GET | /api/grade-scales | |
| PUT | /api/subject-results/{subjectId} | |
| GET | /api/assessments | |
| POST | /api/assessments | Idempotency-Key supported |
| PATCH | /api/assessments/{id} | |
| DELETE | /api/assessments/{id} | |
| GET | /api/tasks | |
| POST | /api/tasks | Idempotency-Key supported |
| PUT | /api/tasks/{id} | |
| DELETE | /api/tasks/{id} | |
| GET | /api/schedule | Blocks for a day, all sources |
| POST | /api/schedule | Manual block; Idempotency-Key supported |
| PATCH | /api/schedule/{id} | |
| DELETE | /api/schedule/{id} | |
| POST | /api/schedule/generate | Free heuristic optimizer |
| POST | /api/ai/study-plan | Student Pro (above) |
| GET | /api/study-sessions | Focus timer |
| POST | /api/study-sessions | Idempotency-Key supported |
| GET | /api/habits | |
| POST | /api/habits | Idempotency-Key supported |
| PUT | /api/habits/{id} | |
| DELETE | /api/habits/{id} | |
| POST | /api/habits/{id}/log/{date} | |
| DELETE | /api/habits/{id}/log/{date} | |
| GET | /api/notes | |
| POST | /api/notes | Idempotency-Key supported |
| GET | /api/notes/{id} | |
| PUT | /api/notes/{id} | |
| DELETE | /api/notes/{id} | |
| GET | /api/files | |
| POST | /api/files | Multipart upload |
| DELETE | /api/files/{id} | |
| GET | /api/files/{id}/download | |
| GET | /api/flashcards | |
| GET | /api/flashcards/{id} | |
| DELETE | /api/flashcards/{id} | |
| POST | /api/flashcards/{id}/review | |
| GET | /api/flashcards/review | Due cards |
| GET | /api/quiz/{id} | |
| POST | /api/quiz/{id}/submit | |
| GET | /api/pyq/papers | |
| POST | /api/pyq/papers | |
| GET | /api/pyq/papers/{id} | |
| DELETE | /api/pyq/papers/{id} | |
| POST | /api/pyq/generate | |
| GET | /api/digest | |
| GET | /api/search | |
| GET | /api/notification-prefs | |
| PUT | /api/notification-prefs | |
| POST | /api/ai/explain | |
| POST | /api/ai/flashcards/generate | |
| POST | /api/ai/quiz/generate | |
| GET | /api/ai/ocr | |
| POST | /api/ai/ocr | |
| POST | /api/ai/transcribe | |
| GET | /api/ai/usage | |
| GET | /api/community | |
| POST | /api/community | Pro upload |
| GET | /api/community/{id}/download | |
| GET | /api/library-items | |
| POST | /api/library-items | |
| PATCH | /api/library-items/{id} | |
| DELETE | /api/library-items/{id} | |
| POST | /api/push-tokens | New (above) |
| DELETE | /api/push-tokens | New (above) |
| GET | /api/widget/today | New (above) |
