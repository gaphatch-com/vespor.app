# Area — AI

Study-tool generation. Client: `frontend/src/lib/anthropic.ts` (provider-swappable, OpenAI chat format).

**Provider:** **DeepSeek** — `deepseek-chat`, endpoint `api.deepseek.com/v1`, auth `DEEPSEEK_API_KEY`. _(History: NVIDIA NIM → Groq (Jul 4) → DeepSeek (Jul 14). OpenAI-compatible, so each swap was just ENDPOINT + MODEL + auth env.)_ ⚠️ AI is guarded until `DEEPSEEK_API_KEY` is set in Vercel.
_Last updated: 2026-07-11._

---

## Built (current state)

- **5 AI routes:** `ai/chat` (streaming SSE copilot), `ai/explain`, `ai/flashcards/generate`, `ai/quiz/generate`, `ai/mindmap`.
- **Rate limiting:** per-tier (`ai-rate-limit.ts`) — free = 3 generations/day, chat capped.
- **Stream personas** (`lib/stream-persona.ts`): one sentence appended to the system prompt per stream (engineering/medical/commerce examples); null/OTHER = generic.
- **Resilience:** 45s upstream timeout (`AbortSignal.timeout`) + graceful 502; upstream-error logging (`[ai] …` in Vercel logs).

## Changed this cycle (Jul 4)

- **Provider migration NVIDIA → Groq** (#43) — drop-in: only ENDPOINT + MODEL + auth env var changed; request/response shape + SSE parsing unchanged.
- Added **45s timeout guard** (#42) and **upstream-error logging** (#41).
- Wired **stream-aware personas** into all 5 routes via `getCurrentStream` (#37).
- Verified on prod: explainer 200 in ~10s (real structured output), flashcards created a 3-card deck.

## To-do

- ✅ **BUG-009 resolved** — swapped Groq → DeepSeek (Jul 14); the 45s timeout guard stays. Monitor DeepSeek latency/quota under real load.
- 🔵 Later: AI tutor / RAG over the student's own material (pgvector ready); tune rate limits with real usage.

## Watch-outs

- Provider is swappable in one file (`anthropic.ts`): ENDPOINT + MODEL + `DEEPSEEK_API_KEY`. `ANTHROPIC_API_KEY` is available locally as an alternate.
- History: **NVIDIA 401** (bad key) then **hang** (BUG-004/005) — always keep the timeout guard + logging so the next provider hiccup is diagnosable, not a silent 502.
