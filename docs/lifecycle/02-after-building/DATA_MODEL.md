# Data Model — Vespor

_Phase 2 · After building · Owner: Eng/DB · Status: living_

> Canonical schema: `database/prisma/schema.prisma` (synced to `frontend/prisma/` via `npm run sync:schema`). Supabase project `jhzlyipurjooqclnlijk` — **44 tables, pgvector, RLS on every table**, storage, 20 seeded universities. This doc is the conceptual map; the schema file is the source of truth.

## Principles

- **Every table is user-scoped** and protected by Row-Level Security keyed to the Clerk user id. No query returns another user's rows.
- **pgvector** columns store embeddings for semantic search over the student's own material.
- **Storage** (files, OCR images) lives in Supabase Storage; DB holds metadata + paths.

## Core entity groups

### Identity & org
| Table | Purpose |
|-------|---------|
| `users` / profiles | Clerk-linked user, tier (free / student_pro), settings. |
| `universities` | Seeded list (20) for onboarding. |
| `subscriptions` | Tier, gateway (Stripe/Razorpay), status, period. |

### Academic structure
| Table | Purpose |
|-------|---------|
| `subjects` | Per-user subject; attendance threshold, metadata. |
| `notes` | Rich-text notes (TipTap) linked to subject. |
| `files` | File metadata + storage path, linked to subject. |
| `tasks` | Deadlines/to-dos; due date, status, subject link. |
| `attendance` | Per-lecture present/absent records; feeds bunk calc. |

### AI & knowledge
| Table | Purpose |
|-------|---------|
| `embeddings` (pgvector) | Vector index over notes/files for semantic search + AI grounding. |
| `flashcards` / `quizzes` | Generated study artifacts. |
| `pyq_papers` / `pyq_questions` | Uploaded past papers + extracted questions for PYQ analysis. |
| `ai_usage` | Per-user AI call log for rate limiting + cost tracking. |

### Community & comms
| Table | Purpose |
|-------|---------|
| `community_items` | Shared notes/materials, discoverable by subject/university. |
| `telegram_accounts` | Telegram `chatId` ↔ user mapping for the bot (universal channel; created via `db:push` Jul 14). |
| `whatsapp_accounts` | Phone ↔ user mapping for the bot (Pro-only channel). |
| `bot_messages` | Inbound/outbound bot log; `platform` enum `{ TELEGRAM, WHATSAPP }`. |
| `notifications` / reminders | Scheduled reminders (email/chat). |

> The full 44-table set includes teacher/institution-facing tables (courses, submissions, timetable_slots, announcements, etc.) staged for later tiers — see `docs/Vespor_PRD_BetaV1.md` §data model.

## Relationships (simplified)

```
users ─┬─< subjects ─┬─< notes
       │             ├─< files ─── (Supabase Storage)
       │             ├─< tasks
       │             ├─< attendance
       │             └─< flashcards / quizzes / pyq_papers
       ├─< subscriptions
       ├─< whatsapp_links
       └─< community_items (shared)
notes/files ─< embeddings (pgvector)
```

## Row-Level Security

- Policy pattern: `user_id = auth.uid()` (or Clerk id mapping) for select/insert/update/delete on every table.
- Community items expose a controlled read path for shared content only.
- Server admin client (`supabase-server.ts`) bypasses RLS and must never reach the client.

## Migrations & sync

1. Edit `database/prisma/schema.prisma` (canonical).
2. Generate/apply migration.
3. `npm run sync:schema` to copy into `frontend/prisma/` for deploy.
4. Verify RLS policies exist for any new table **before** it ships (quality gate).

## Data lifecycle

- **Deletion:** user-initiated delete cascades their rows + storage objects.
- **Retention:** `ai_usage` retained for cost/limits; PII minimized.
- **Backups:** Supabase managed backups (see [../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md](../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md)).

---

Related: [ARCHITECTURE_AS_BUILT.md](ARCHITECTURE_AS_BUILT.md) · [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md) · `database/prisma/schema.prisma`.
