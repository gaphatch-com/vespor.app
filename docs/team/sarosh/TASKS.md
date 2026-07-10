# Sarosh — My Tasks

**My personal task list** (AI & cloud/infra). Full context: [`README.md`](./README.md). Live board: [`../../project-space/`](../../project-space/README.md) · your area: [`areas/ai.md`](../../project-space/areas/ai.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
_Updated: 2026-07-04 · MVP 2026-07-06 · Beta 2026-08-01._

---

## ✅ Done (shipped)
- [x] Supabase project + pgvector + migration (44 tables) + RLS + storage + universities seeded
- [x] Vercel connected, env vars, deploy live (`scholr-phi-opal.vercel.app`, auto-deploy from `main`)
- [x] Storage buckets + free/Pro limits + signed URLs
- [x] AI APIs — flashcards, quiz, explainer, mindmap, chat
- [x] `src/lib/ai-rate-limit.ts` — free 3/day, Pro unlimited, 429 over limit
- [x] **AI provider migration NVIDIA → Groq** (`llama-3.3-70b-versatile`, #43) — NVIDIA free tier hung on completions
- [x] AI **45s timeout guard** (#42) + **upstream-error logging** (#41) — verified generating on prod
- [x] Stream-aware AI personas wired into all 5 routes (#37)

## 🔴 Now — before MVP (Jul 6)
- [ ] **Monitor Groq reliability** (BUG-009) — watch latency/queue under load; ready to swap tier/provider (client is one-file swappable)
- [ ] Support Nisham on the **production Clerk** deploy + `CLERK_WEBHOOK_SECRET` in Vercel

## 🔵 Before Beta (Aug 1)
- [ ] **Sentry + PostHog** — add DSNs/keys, verify events flow
- [ ] **Resend** — API key + verified domain + `CRON_SECRET` + `vercel.json` cron (email digests)
- [ ] Infra for **Razorpay + WhatsApp** webhooks when keys arrive
- [ ] Perf: Lighthouse ≥ 85; custom domain (with Nisham)
- [ ] Later: OpenAI embeddings → pgvector (semantic search, Phase 2)

---

> ⚠️ Note: AI is now **Groq**, not the Anthropic SDK — provider config is in `frontend/src/lib/anthropic.ts` (ENDPOINT + MODEL + `GROQ_API_KEY`). Never commit secrets; `supabase-server.ts` is admin-only. Log infra/AI bugs in [`../../project-space/BUGS.md`](../../project-space/BUGS.md).
