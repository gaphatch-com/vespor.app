# API Reference — Vespor

_Phase 2 · After building · Owner: Eng · Status: living_

> This documents the intended/actual HTTP surface under `frontend/src/app/api/*` (Next.js route handlers) plus the `backend/` webhook surface. Update as endpoints ship. Verify against the code before relying on any signature here.

## Conventions

- **Base:** same-origin (`/api/...`) for app routes; `backend/` for webhooks/async.
- **Auth:** Clerk session (server-side) for user routes; the authenticated user id scopes all data via RLS. Unauthenticated calls → `401`.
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
| POST | `/api/attendance` | `{ subjectId, date, status }` | attendance record |
| GET | `/api/subjects/:id/attendance` | — | records + computed bunk projection |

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
