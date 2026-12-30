// Groq client — audio transcription + image OCR for the AI-extras routes.
// Provider: Groq (api.groq.com) — OpenAI-compatible API, same fetch shape as
// ai.ts. DeepSeek is text-only; Whisper (audio) and LLaVA (vision) live here.
const ENDPOINT = "https://api.groq.com/openai/v1"

// Audio is slow — a 90-minute lecture transcription legitimately takes
// minutes. 120 s is still far under the serverless limit.
const AUDIO_TIMEOUT_MS = 120_000
const OCR_TIMEOUT_MS = 45_000

const TRANSCRIBE_MODEL = process.env.GROQ_TRANSCRIBE_MODEL || "whisper-large-v3"
const OCR_MODEL = process.env.GROQ_OCR_MODEL || "llava-v1.5-7b-4096-preview"

export function groqConfigured() {
  return Boolean(process.env.GROQ_API_KEY)
}

/** POST /audio/transcriptions — multipart file, returns `{text, segments}`. */
export async function transcribeAudio(
  file: File,
  mimeType: string
): Promise<{
  text: string
  segments?: { start: number; end: number; text: string }[]
}> {
  const form = new FormData()
  form.append("file", file, `audio.${mimeType.split("/")[1] ?? "m4a"}`)
  form.append("model", TRANSCRIBE_MODEL)
  // "verbose_json" adds segment timestamps (start/end per chunk) — the route
  // materializes LectureSegment rows from them.
  form.append("response_format", "verbose_json")

  let res: Response
  try {
    res = await fetch(`${ENDPOINT}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: form,
      signal: AbortSignal.timeout(AUDIO_TIMEOUT_MS),
    })
  } catch (err) {
    console.error("[groq] transcribe fetch failed:", (err as Error).message)
    throw err
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    console.error(`[groq] transcribe upstream ${res.status}:`, detail.slice(0, 500))
    throw new Error(`Transcription failed (${res.status}): ${detail.slice(0, 200)}`)
  }

  return (await res.json()) as {
    text: string
    segments?: { start: number; end: number; text: string }[]
  }
}

/**
 * OCR an image via the chat endpoint — LLaVA reads the image from a data URI
 * and returns all visible text. Prompt is strict: transcription, not analysis.
 */
export async function ocrImage(
  imageData: Buffer,
  mimeType: string
): Promise<{ text: string; tokens: number }> {
  const dataUri = `data:${mimeType};base64,${imageData.toString("base64")}`

  let res: Response
  try {
    res = await fetch(`${ENDPOINT}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OCR_MODEL,
        messages: [
          {
            role: "system",
            content:
              "Transcribe all visible text exactly, preserving order and line breaks. Output only the text — no commentary, no summaries.",
          },
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: dataUri } },
            ],
          },
        ],
        temperature: 0,
        max_tokens: 1024,
      }),
      signal: AbortSignal.timeout(OCR_TIMEOUT_MS),
    })
  } catch (err) {
    console.error("[groq] ocr fetch failed:", (err as Error).message)
    throw err
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    console.error(`[groq] ocr upstream ${res.status}:`, detail.slice(0, 500))
    throw new Error(`OCR failed (${res.status}): ${detail.slice(0, 200)}`)
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
    usage?: { total_tokens?: number }
  }
  return {
    text: json.choices?.[0]?.message?.content ?? "",
    tokens: json.usage?.total_tokens ?? 0,
  }
}
