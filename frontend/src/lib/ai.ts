// AI client for study-tool generation.
// Provider: DeepSeek (api.deepseek.com) — OpenAI-compatible chat API.
// To swap providers (e.g. Groq, Gemini), change ENDPOINT + MODEL + the auth
// env var below; the request/response shape is the OpenAI chat format.
const ENDPOINT = "https://api.deepseek.com/v1/chat/completions"
// Overridable via DEEPSEEK_MODEL so the model can be swapped without a code
// change. The default is the CURRENT model, deliberately: "deepseek-chat" was
// deprecated on 2026-07-24, so leaving it as the fallback meant any
// environment that had not set DEEPSEEK_MODEL — a fresh deploy, a preview
// build, a new contributor's .env — silently called a dead model and every AI
// feature failed. A default has to be something that works when nobody has
// configured anything.
const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-v4-flash"

// Abort a stuck upstream call rather than letting it run to the serverless
// function limit (~300s). When the provider works, completions return in well
// under this; when it hangs, we fail fast with a clean 502 instead of a
// multi-minute spinner + gateway timeout.
const AI_TIMEOUT_MS = 45_000

export function aiConfigured() {
  return Boolean(process.env.DEEPSEEK_API_KEY)
}

// Pull the first JSON object/array out of a model response (tolerates fences/prose).
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.search(/[[{]/)
  const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"))
  return start >= 0 && end > start ? candidate.slice(start, end + 1) : candidate
}

// Calls the model and returns parsed JSON of type T + token count. Throws on failure.
export async function generateJson<T>(
  system: string,
  user: string,
  maxTokens = 2048
): Promise<{ data: T; tokens: number }> {
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        // DeepSeek V4 models default to THINKING mode (streams reasoning_content
        // with content:null, burns extra tokens, and can truncate/empty the
        // real answer under our max_tokens cap). We want fast, cheap,
        // JSON-only completions, so disable it.
        thinking: { type: "disabled" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.4,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    })
  } catch (err) {
    // Network-level failure or timeout abort — no HTTP status. An AbortError
    // here means the provider didn't respond within AI_TIMEOUT_MS.
    console.error("[ai] generateJson fetch failed:", (err as Error).message)
    throw err
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    console.error(
      `[ai] generateJson upstream ${res.status} (${MODEL}):`,
      detail.slice(0, 500)
    )
    throw new Error(
      `AI request failed (${res.status}): ${detail.slice(0, 200)}`
    )
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
    usage?: { total_tokens?: number }
  }
  const text = json.choices?.[0]?.message?.content ?? ""
  const tokens = json.usage?.total_tokens ?? 0
  return { data: JSON.parse(extractJson(text)) as T, tokens }
}

export type ChatMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

// Streams a chat completion from DeepSeek (OpenAI-compatible SSE). Returns the
// raw upstream Response so the caller can transform the token stream.
export async function streamChat(
  messages: ChatMessage[],
  maxTokens = 1024
): Promise<Response> {
  return fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      // Disable V4 thinking mode — otherwise the stream sends reasoning_content
      // (content:null) and the chat route, which reads only delta.content,
      // renders nothing until thinking ends (and may truncate the answer).
      thinking: { type: "disabled" },
      messages,
      temperature: 0.6,
      max_tokens: maxTokens,
      stream: true,
      // Emit a final usage chunk so the caller can record real token spend
      // (needed for the global AI_TOKEN_BUDGET cap).
      stream_options: { include_usage: true },
    }),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
  })
}
