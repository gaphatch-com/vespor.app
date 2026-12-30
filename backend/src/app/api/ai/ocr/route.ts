import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import {
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { groqConfigured, ocrImage } from "@/lib/ai/groq"
import { generateJson, aiConfigured } from "@/lib/ai/client"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"

const MAX_IMAGE_BYTES = 15 * 1024 * 1024 // 15 MB per capture

const ACTIONS = z.enum(["note", "flashcards", "text"])

// GET /api/ai/ocr — the user's past screenshot captures.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:ocr:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const captures = await prisma.ocrCapture.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      subjectId: true,
      imageUrl: true,
      extractedText: true,
      summary: true,
      createdAt: true,
    },
  })

  return NextResponse.json(
    captures,
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } }
  )
}

// POST /api/ai/ocr — screenshot → text, optionally straight into a note or a
// flashcard deck. Multipart: image, optional subjectId + action. Counts
// against the daily AI cap.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!groqConfigured()) {
    return NextResponse.json(
      { error: "OCR isn't set up yet (missing key)." },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const burst = checkRateLimit(
    `${user.id}:ai:ocr`,
    RATE_LIMITS.upload.limit,
    RATE_LIMITS.upload.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  const limit = await checkAiLimit(user.id, user.plan)
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "You've used your 3 free AI generations today.",
        upgradeRequired: true,
      },
      { status: 429 }
    )
  }

  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }

  const file = form.get("image")
  const actionRaw = form.get("action")
  const action = ACTIONS.safeParse(actionRaw).success
    ? (actionRaw as "note" | "flashcards" | "text")
    : "text"
  const subjectIdRaw = form.get("subjectId")
  const subjectId =
    typeof subjectIdRaw === "string" && subjectIdRaw.length <= 100
      ? subjectIdRaw
      : null

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 })
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Please upload an image." }, { status: 400 })
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image is too large (15 MB max)." },
      { status: 413 }
    )
  }

  if (subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: subjectId, userId: user.id },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  // Reserve the daily-cap row only now — validated requests count, garbage
  // uploads (missing image, wrong mime, oversized) must not burn quota.
  const usage = await logAiUsage(user.id, "ocr", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  let ocrResult
  try {
    ocrResult = await ocrImage(Buffer.from(await file.arrayBuffer()), file.type)
  } catch {
    return NextResponse.json(
      { error: "OCR failed. Please try again." },
      { status: 502 }
    )
  }
  await recordAiTokens(usage.id, ocrResult.tokens)

  const text = ocrResult.text.trim()
  if (!text) {
    return NextResponse.json(
      { error: "No text found in that image." },
      { status: 502 }
    )
  }

  // Store the capture image + row.
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `ocr/${user.id}/${Date.now()}-${safeName}`
  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage
    .from("scholr-files")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type || "image/png",
      upsert: false,
    })
  if (error) {
    console.error("[ocr] storage upload failed:", error.message)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }

  const capture = await prisma.ocrCapture.create({
    data: {
      userId: user.id,
      subjectId,
      imageUrl: path,
      extractedText: text,
      summary: null,
    },
  })

  let noteId: string | null = null
  let deckId: string | null = null

  if (action === "note") {
    // `Note.content` is TipTap rich-doc JSON — write the minimal doc shape so
    // the web editor renders it (a plain string would not).
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text }],
        },
      ],
    }
    const note = await prisma.note.create({
      data: {
        userId: user.id,
        subjectId,
        title: "OCR capture",
        content: doc as unknown as object,
      },
    })
    noteId = note.id
  }

  if (action === "flashcards") {
    if (!aiConfigured()) {
      return NextResponse.json(
        {
          captureId: capture.id,
          extractedText: text,
          error: "Flashcard generation isn't set up yet (missing key).",
        },
        { status: 201 }
      )
    }
    type Cards = { cards: { front: string; back: string }[] }
    try {
      const result = await generateJson<Cards>(
        "You are an expert study assistant that writes clear, accurate flashcards. Respond with ONLY valid JSON, no prose.",
        `Create up to 10 flashcards from the text. Return JSON exactly: {"cards":[{"front":"question or term","back":"answer or definition"}]}\n\nText:\n${text.slice(0, 8000)}`
      )
      await recordAiTokens(usage.id, result.tokens)
      const cards = (result.data.cards ?? [])
        .filter((c) => c?.front && c?.back)
        .slice(0, 10)
      if (cards.length > 0) {
        const deck = await prisma.flashcardDeck.create({
          data: {
            userId: user.id,
            subjectId,
            title: "OCR flashcards",
            cardCount: cards.length,
            flashcards: {
              create: cards.map((c) => ({ front: c.front, back: c.back })),
            },
          },
        })
        deckId = deck.id
      }
    } catch {
      // Cards failed but the OCR itself succeeded — return the capture.
    }
  }

  return NextResponse.json(
    {
      captureId: capture.id,
      extractedText: text,
      noteId,
      deckId,
    },
    { status: 201 }
  )
}
