# API Reference — Vespor

_Phase 2 · After building · Owner: Eng · Status: living_

> This documents the intended/actual HTTP surface under `frontend/src/app/api/*` (Next.js route handlers) plus the `backend/` webhook surface. Update as endpoints ship. Verify against the code before relying on any signature here.

## Conventions

- **Base:** same-origin (`/api/...`) for app routes; `backend/` for webhooks/async.
- **Auth:** Clerk session (server-side) for user routes. Unauthenticated calls → `401`. **Data is scoped by the route handler, not by RLS** — Prisma connects over `DIRECT_URL` as the `postgres` role, which bypasses RLS entirely, so every handler must filter by the current user's id itself. RLS is defense-in-depth for the Supabase anon key only. Forgetting the filter is a real IDOR.
- **Format:** JSON in/out. Errors: `{ "error": string, "code"?: string }` with appropriate HTTP status.
- **Rate limits:** AI routes limited per tier (Free vs Student Pro). Exceeding → `429`.

## App endpoints (representative)

### Subjects
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/subjects` | — | user's subjects |
| POST | `/api/subjects` | `{ name, code?, attendanceThreshold? }` | created subject |
| PATCH | `/api/subjects/:id` | partial subject | updated subject |
| DELETE | `/api/subjects/:id` | — | `204` |

### Notes
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/subjects/:id/notes` | — | notes for subject |
| POST | `/api/notes` | `{ subjectId, title, content }` | created note |
| PATCH | `/api/notes/:id` | partial | updated note |
| DELETE | `/api/notes/:id` | — | `204` |

### Files / Storage
| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/files/upload` | multipart / signed-url flow | file record + storage path |
| GET | `/api/subjects/:id/files` | — | files for subject |
| DELETE | `/api/files/:id` | — | `204` |

### Attendance + bunk
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/attendance?subjectId=` | — | `{ records, threshold }` |
| POST | `/api/attendance` | `{ subjectId, status, sessionStatus?, date?, note? }` | record (`201` new / `200` updated) |
| PATCH | `/api/attendance/:id` | `{ status?, sessionStatus?, note? }` | updated session |
| DELETE | `/api/attendance/:id` | — | `{ ok: true }` |
| GET | `/api/attendance/summary` | — | per-subject `{ percentage, state, canBunk, mustAttend, margin }` |
| GET | `/api/attendance/unmarked` | — | past sessions with no answer yet |
| POST | `/api/attendance/settings` | `{ subjectId, minThreshold }` | per-subject requirement |

> `status` is **nullable** — `null` means the class exists but has not been answered for, and counts toward neither side of the percentage. `sessionStatus: "CANCELLED"` means the class did not happen. `GET /summary` and `/unmarked` also materialise sessions from the timetable as a side effect (`lib/sessions.ts`), which is why there is no session cron.

### Marks, grades and CGPA
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/marks` | — | every subject with columns, assessments, result + `cgpa` |
| GET | `/api/assessments?subjectId=` | — | assessments |
| POST | `/api/assessments` | `{ subjectId, title, type, category, maxMarks, marksObtained?, when? }` | created |
| PATCH | `/api/assessments/:id` | partial | updated |
| DELETE | `/api/assessments/:id` | — | `{ ok: true }` |
| PUT | `/api/subject-results/:subjectId` | `{ gradeLetter, gradeValue, scaleId?, countsTowardGpa? }` | result (both `null` deletes it) |
| GET | `/api/grade-scales` | — | system + own scales with entries |
| GET/POST | `/api/semesters` | `{ name, number, labelType, startDate, endDate }` | terms |
| POST | `/api/marks/import` | `{ csv }` | `{ plan }` — **preview only, writes nothing** |
| POST | `/api/marks/import/commit` | `{ csv }` | `{ imported, skipped }` |

> `/commit` re-parses the raw CSV server-side rather than accepting the client's parsed rows, so what was approved is exactly what is written.

### Briefing (digest)
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/digest` | — | today's payload — the same object the cron sends |
| GET/PUT | `/api/notification-prefs` | partial prefs (+ `timezone`) | prefs (created on first read) |
| GET | `/api/cron/digest` | — | `Bearer $CRON_SECRET`; hourly; `?dry=1` sends nothing |

### Search
| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/search?q=` | — | hits across subjects, tasks, notes, assessments, files (min 2 chars) |

### AI study tools
| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/ai/flashcards` | `{ subjectId? , sourceText }` | flashcards |
| POST | `/api/ai/quiz` | `{ subjectId?, sourceText }` | quiz |
| POST | `/api/ai/explainer` | `{ topic / sourceText }` | explanation |
| POST | `/api/ai/mindmap` | `{ topic / sourceText }` | mindmap structure |
| POST | `/api/ai/chat` | `{ messages }` | copilot reply (streamed) |

> Backing model: **DeepSeek** (`deepseek-chat`, OpenAI-compatible) for all AI study tools + chat; the client (`lib/anthropic.ts`) is provider-swappable (was Groq). Needs `DEEPSEEK_API_KEY`. Always call system-side; never expose provider keys to the client.

### PYQ (planned)
| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/pyq/upload` | paper file | extracted questions |
| GET | `/api/pyq/analysis?subjectId=` | — | topic-frequency + prediction |

### Billing (planned)
| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/billing/checkout` | create Stripe/Razorpay checkout for Student Pro |
| GET | `/api/billing/status` | current tier/entitlement |

## Webhooks (signature-verified — reject on mismatch)

| Source | Path | Verify |
|--------|------|--------|
| Clerk | `/api/webhooks/clerk` | Svix signature |
| Stripe | `/api/webhooks/stripe` | Stripe signature (`stripe-signature`) |
| Razorpay | `/api/webhooks/razorpay` | HMAC (`x-razorpay-signature`) |
| Telegram | `/api/webhooks/telegram` | secret-token header (`X-Telegram-Bot-Api-Secret-Token`) + `update_id` dedup. Universal channel (free + Pro). `/api/telegram/link` issues the one-time link code. |
| WhatsApp | `/api/webhooks/whatsapp` | verify token (GET) + payload signature (POST). Pro-only channel — `/api/whatsapp/link` POST 403s for free users. |

## Error codes

| HTTP | Meaning |
|------|---------|
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Authenticated but not entitled (tier/ownership) |
| 404 | Not found or not owned (RLS) |
| 429 | Rate limit (AI/tier) |
| 5xx | Server / provider failure — degrade gracefully |

---

Related: [ARCHITECTURE_AS_BUILT.md](ARCHITECTURE_AS_BUILT.md) · [DATA_MODEL.md](DATA_MODEL.md) · [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md).
