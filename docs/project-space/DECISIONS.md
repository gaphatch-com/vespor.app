# Decision Log

Key product & technical decisions and **why** — so the reasoning isn't lost. Lightweight ADR (Architecture Decision Record) style. Newest first.

_Format: `DEC-###` · date · decision · why · status (✅ Active · ♻️ Superseded · ⏸ Revisit)._
_Last updated: 2026-07-15._

---

| ID | Date | Decision | Why | Status |
|---|---|---|---|---|
| DEC-020 | 2026-07-15 | **"Warm Paper" is the single cross-platform design language** (web + iOS + Android). All-in design tokens into `globals.css` (cream #FAF9F5 / warm-charcoal #1F1E1D surfaces, coral #C96442 primary, 6-color subject palette). Display font: Manrope → **Fraunces** serif. Replaces the half-finished "Register" ledger + "calm elevation" glass directions. | Unify web and iOS under one visual identity; end the three-vocabulary fragmentation. iOS app already nailed it; adopt it as truth. | ✅ Active |
| DEC-019 | 2026-07-15 | **Personal `ClassSlot` model** (per-Subject timetable) is distinct from the Course-layer `TimetableSlot` model. `ClassSlot` = students' personal weekly schedules; `TimetableSlot` = institutional course calendars (future teacher/multi-campus modes). | Avoids conflating student schedules with institution schedules (different ownership, scope, schema nesting). Both models coexist; clarify usage. | ✅ Active |
| DEC-018 | 2026-07-15 | **AI chat entity-creation via JSON-mode, not tool-calling.** `/api/ai/chat/action` detects intent (create-subject / add-task / save-note) via `response_format: { type: "json_object" }` to reliably extract params from conversational messages. | Tool-calling (even OpenAI's `tools`) is fragile on smaller models under ambiguous input — wrong tool chosen or falls back to chat. JSON schema is deterministic, validated client-side, cheaper. | ✅ Active |
| DEC-017 | 2026-07-14 | **Messaging: Telegram bot is the universal channel (free + Pro); WhatsApp is Pro-only.** Added `lib/telegram*.ts`, `api/webhooks/telegram`, `api/telegram/link`, `TelegramAccount` model (`db:push` done); `/api/whatsapp/link` POST now 403s for free users; `PLAN_LIMITS.telegramBot=true` both tiers, `whatsappBot` Pro-only. Bot API base configurable (`TELEGRAM_API_BASE_URL`). | Telegram has no approval friction (WhatsApp needs slow Meta business verification), so it can ship the free-tier bot immediately; WhatsApp is kept as a premium channel. The "WhatsApp groups" *problem* framing in copy stays (that pain is real). | ✅ Active |
| DEC-016 | 2026-07-14 | **AI provider = DeepSeek** (`deepseek-chat`, OpenAI-compatible) — swapped from Groq. `lib/anthropic.ts` `ENDPOINT`/`MODEL`/`DEEPSEEK_API_KEY`. | Founder choice for capability/cost; resolves BUG-009 (Groq free-tier reliability). Client stays provider-swappable (drop-in, OpenAI chat format). ⚠️ requires `DEEPSEEK_API_KEY` set in Vercel or AI features are guarded/down. | ✅ Active (supersedes DEC-010) |
| DEC-015 | 2026-07-14 | **Dropped the `vespor.ed.co` (formerly `scholr.ed.co`) custom domain plan** — `vespor.app` is the only production domain going forward. Production Clerk still lands at Beta, but without a second domain to provision DNS/SSL for. | Founder call: `vespor.app` already gives Clerk a controllable domain, so the second custom domain was redundant — one less DNS/SSL surface to maintain. | ✅ Active (supersedes the domain portion of DEC-011) |
| DEC-014 | 2026-07-14 | **GitHub org `gaphatch-com`** — repo transferred from `devcnisham/vespor` to `gaphatch-com/vespor.app`; org-based collaboration model with team branches + CODEOWNERS. | Studio branding (Gaphatch); supports team workflow (Affan on frontend, Ayham on backend, Nisham overall lead); GitHub Projects for bug/feature/sprint tracking; long-lived branches (`frontend`, `backend`, ai/database/mobile) for scoped PRs. Planned for Beta to enable multi-contributor PRs without requiring main-branch write access. | ✅ Active |
| DEC-013 | 2026-07-10 | **Primary URL = https://vespor.app** (vespor.app domain live, DNS configured, SSL issued) | vespor.app domain bought and configured; clean branded URL instead of a .vercel.app subdomain. vespor-in.vercel.app remains as fallback. | ✅ Active |
| DEC-012 | 2026-07-06 | **MVP URL = `vespor-in.vercel.app`** (dev Clerk) | `vespor.vercel.app` was taken; `vespor-in` fits India-first. Clean shareable URL without waiting on custom-domain DNS. | ✅ Active |
| DEC-011 | 2026-07-06 | **MVP ships on the dev Clerk instance; production Clerk → Beta** | Production Clerk requires a domain with controllable DNS (`.vercel.app` can't). Dev instance works (verified 10/10 E2E); ~100-user cap is fine for a soft/investor MVP. ~~Custom domain `vespor.ed.co` + prod Clerk land at Beta.~~ Domain portion superseded by DEC-015 — prod Clerk will use `vespor.app` instead. | ✅ Active (domain detail superseded by DEC-015) |
| DEC-010 | 2026-07-04 | **AI provider = Groq** (`llama-3.3-70b-versatile`) | NVIDIA free tier authenticated but hung on completions; Groq is OpenAI-compatible (drop-in), fast, free tier. Client stays provider-swappable. | ♻️ Superseded by DEC-016 (→ DeepSeek) |
| DEC-009 | 2026-07-04 | **AI client has a 45s upstream timeout + error logging** | A hanging provider ran to Vercel's ~300s limit (5-min spinner). Fail fast + graceful 502; log upstream status so outages are diagnosable. | ✅ Active |
| DEC-008 | 2026-07-04 | **/admin gated by Clerk email allowlist** (`ADMIN_EMAILS`), not a shared password | A short shared password with no rate limit is weak for a founder dashboard; Clerk is already the auth system. No secret to leak. | ✅ Active (supersedes DEC-007) |
| DEC-007 | 2026-07-03 | Admin behind a single `ADMIN_SECRET` password (interim) | Ship the founder dashboard before Clerk keys were fully trusted for admin. | ♻️ Superseded by DEC-008 |
| DEC-006 | 2026-07-03 | **Streams = "minimal persona"** (stream at onboarding + branch chips + community filter + AI prompt tone), not separate apps | Deliver Engineering+Medical differentiation cheaply for Beta without forking the product. | ✅ Active |
| DEC-005 | 2026-07-03 | **Modes: Engineering (MVP) + Medical (Beta); Commerce deferred**; India-only launch | Focus + founder-market fit; medical carries the bunk calculator (NMC 75% rule). Commerce reserved in the enum, UI disabled. | ✅ Active |
| DEC-004 | ~Sprint 3 | AI on **NVIDIA NIM** free tier (Llama 3.3 70B) | Free, OpenAI-compatible, avoids per-call cost against the ₹99 price. | ♻️ Superseded by DEC-010 |
| DEC-003 | pre-launch | **Waitlist gate** pre-launch (`NEXT_PUBLIC_WAITLIST_MODE`) | Capture demand + seed campuses before opening sign-up; one flag flips to open. | ✅ Active |
| DEC-002 | Sprint 1 | **Clerk v6 pinned** (not v7) | v7 needs Next 15; the app is on Next 14. Revisit during a Next 15 migration. | ⏸ Revisit (post-Beta) |
| DEC-001 | Sprint 1 | **Stack:** Next.js 14 · Supabase+Prisma · Tailwind 3.4 + shadcn v2 · Vercel · monorepo (npm workspaces) | Fast, typed, one codebase → web + native mobile (SwiftUI + Compose); managed DB/auth to move fast with a small team. | ✅ Active |

---

## How to add
Next `DEC-###`, today's date, the decision in one line, the "why," and a status. When a later decision replaces one, mark the old `♻️ Superseded by DEC-###`.
