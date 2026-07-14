# Glossary

Shared vocabulary — so everyone means the same thing. Add terms as they come up.

_Last updated: 2026-07-11._

---

| Term | Meaning |
|---|---|
| **Academic second brain** | Vespor's positioning — one app for a student's whole academic life (subjects, notes, files, deadlines, attendance), made useful by AI. |
| **Stream** | A student's course family: `ENGINEERING · MEDICAL · COMMERCE (reserved) · OTHER`. Drives branch suggestions, community filter, and AI persona. `null` = never asked → treated as OTHER. |
| **Mode** | Product persona variant. Engineering (MVP) + Medical (Beta); Commerce deferred. Implemented as "minimal persona" (see DEC-006), not separate apps. |
| **Bunk calculator** ⭐ | Attendance feature: "can I safely skip this class and stay above the 75% rule?" A signature differentiator. |
| **Student Pro** | Paid tier — ₹99/mo. Unlimited AI, 10 GB storage, community upload. Free tier = capped (e.g. 3 AI generations/day, 5 subjects, 1 GB). |
| **Community library** | Peer-shared notes/papers, filtered by university + stream. Upload is Pro-gated; files stamped with the uploader's stream. |
| **Waitlist mode** | Pre-launch state (`NEXT_PUBLIC_WAITLIST_MODE=true`) — landing CTAs point to `/waitlist` instead of sign-up. Flip to `false` to open. |
| **Guarded** | A service integration written to no-op / return 503 until its keys exist, so the app builds and runs before that service is connected. |
| **Provider-swappable (AI)** | `lib/anthropic.ts` uses the OpenAI chat format, so switching AI vendor = change ENDPOINT + MODEL + auth env var only (now DeepSeek; was NVIDIA). |
| **Sync schema** | `npm run sync:schema` copies the canonical `database/prisma/schema.prisma` into `frontend/prisma/` for deploys. |
| **db:push** | `npm run db:push` — apply schema changes to the live Supabase DB. **Not routine** — only when the schema changes. |
| **Gaphatch / Tuenx** | Gaphatch = the venture studio operating Vespor; Tuenx Technologies Pvt. Ltd. = the holding company. |
| **SCHOLV1** | The Jira project / board for Vespor delivery. |
| **MVP / Beta V1** | Milestones — MVP 2026-07-06 (Engineering), Beta V1 2026-08-01 (full product, both modes). |
