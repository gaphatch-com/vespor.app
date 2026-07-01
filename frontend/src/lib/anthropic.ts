import Anthropic from "@anthropic-ai/sdk"

// Cheap, capable model for study-tool generation (cost discipline — see FINANCIALS).
const MODEL = "claude-haiku-4-5-20251001"

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

// Pull the first JSON object/array out of a model response (tolerates fences/prose).
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.search(/[[{]/)
  const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"))
  return start >= 0 && end > start ? candidate.slice(start, end + 1) : candidate
}

// Calls Claude and returns parsed JSON of type T + token count. Throws on failure.
export async function generateJson<T>(
  system: string,
  user: string,
  maxTokens = 2048
): Promise<{ data: T; tokens: number }> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  })
  const text = res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
  const tokens =
    (res.usage?.input_tokens ?? 0) + (res.usage?.output_tokens ?? 0)
  return { data: JSON.parse(extractJson(text)) as T, tokens }
}
