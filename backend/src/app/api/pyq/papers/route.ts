import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import { groqConfigured, ocrImage } from "@/lib/ai/groq"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import type { ExamType } from "@prisma/client"

const MAX_FILES = 5
const MAX_FILE_BYTES = 20 * 1024 * 1024 // 20 MB per paper

type Extracted = { questions: { question: string; topic?: string }[] }

// GET /api/pyq/papers?subjectId= — the user's uploaded past-year papers.
export async function GET(req: Request) {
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
    `${user.id}:pyq:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId =
    new URL(req.url).searchParams.get("subjectId")?.slice(0, 100) || undefined

  const papers = await prisma.pyqPaper.findMany({
    where: { userId: user.id, ...(subjectId ? { subjectId } : {}) },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      year: true,
      examType: true,
      createdAt: true,
      _count: { select: { questions: true } },
    },
  })

  return NextResponse.json(
    papers.map((p) => ({
      id: p.id,
      title: p.title,
      year: p.year,
      examType: p.examType,
      questionCount: p._count.questions,
      createdAt: p.createdAt,
    })),
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } }
  )
}

// POST /api/pyq/papers — upload past exam papers (PDF/images), OCR them, and
// let DeepSeek pull the questions out into tagged rows. Multipart: file (up
// to 5), optional subjectId + year.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!aiConfigured() || !groqConfigured()) {
    return NextResponse.json(
      { error: "PYQ isn't set up yet (missing key)." },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const burst = checkRateLimit(
    `${user.id}:pyq:write`,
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

  const files = form.getAll("file").filter((f): f is File => f instanceof File)
  const subjectIdRaw = form.get("subjectId")
  const subjectId =
    typeof subjectIdRaw === "string" && subjectIdRaw.length <= 100
      ? subjectIdRaw
      : null
  const yearRaw = form.get("year")
  const year =
    typeof yearRaw === "string" && /^\d{4}$/.test(yearRaw)
      ? parseInt(yearRaw, 10)
      : null

  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 })
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: "Too many files (5 max per upload)." },
      { status: 400 }
    )
  }
  if (files.some((f) => f.size > MAX_FILE_BYTES)) {
    return NextResponse.json(
      { error: "A paper is too large (20 MB max per file)." },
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
  // uploads (missing file, wrong mime, oversized) must not burn quota.
  const usage = await logAiUsage(user.id, "pyq", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  // Extract text per file: images go through Groq LLaVA; PDFs get a simple
  // text layer pass first (native PDF text extraction needs a dependency —
  // most scanned papers are images anyway, so PDFs also fall back to OCR of
  // their first pages via LLaVA is NOT possible; instead we read text-layer
  // PDFs when present and skip purely-scanned ones with a clear error).
  const texts: string[] = []
  for (const file of files) {
    if (file.type.startsWith("image/")) {
      try {
        const result = await ocrImage(
          Buffer.from(await file.arrayBuffer()),
          file.type
        )
        texts.push(result.text.trim())
      } catch {
        return NextResponse.json(
          { error: "OCR failed on one of the papers. Please try again." },
          { status: 502 }
        )
      }
    } else if (file.type === "application/pdf") {
      // Minimal PDF text-layer read: pull out strings between BT/ET text
      // operators. Good enough for digitally-generated papers; scanned PDFs
      // (no text layer) surface the clear error below. The match array is
      // capped — a hostile 20 MB PDF could otherwise yield millions of
      // elements and OOM the request.
      const buffer = Buffer.from(await file.arrayBuffer())
      const raw = buffer.toString("latin1")
      const streams = (raw.match(/\((?:[^()\\]|\\.)*\)\s*Tj/g) ?? []).slice(0, 50_000)
      const extracted = streams
        .map((s) => s.slice(1, s.lastIndexOf(")")).replace(/\\(.)/g, "$1"))
        .join(" ")
      if (extracted.trim().length < 20) {
        return NextResponse.json(
          {
            error:
              "That PDF is scanned with no text layer. Export it as images and upload those.",
          },
          { status: 400 }
        )
      }
      texts.push(extracted.trim())
    } else {
      return NextResponse.json(
        { error: "Unsupported file type — upload PDF or images." },
        { status: 400 }
      )
    }
  }

  const combined = texts.join("\n\n---\n\n")
  if (combined.trim().length < 20) {
    return NextResponse.json(
      { error: "No text found in those papers." },
      { status: 400 }
    )
  }

  // DeepSeek pulls the questions out of the concatenated OCR text.
  let extracted: Extracted
  let tokens = 0
  try {
    const result = await generateJson<Extracted>(
      "You extract exam questions from past-year paper text. Respond with ONLY valid JSON, no prose.",
      `Extract every distinct exam question from the text. Return JSON exactly: {"questions":[{"question":"...","topic":"optional topic"}]}. Do not invent questions; keep each question's wording close to the original.\n\nText:\n${combined.slice(0, 24000)}`
    )
    extracted = result.data
    tokens = result.tokens
  } catch {
    return NextResponse.json(
      { error: "Couldn't read those papers. Try clearer scans." },
      { status: 502 }
    )
  }
  await recordAiTokens(usage.id, tokens)

  const questions = (extracted.questions ?? [])
    .filter((q) => q?.question?.trim())
    .slice(0, 200)
  if (questions.length === 0) {
    return NextResponse.json(
      { error: "No questions found in those papers." },
      { status: 502 }
    )
  }

  // Store the first file for reference + create the paper.
  const first = files[0]
  const safeName = first.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `pyq/${user.id}/${Date.now()}-${safeName}`
  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage
    .from("scholr-files")
    .upload(path, Buffer.from(await first.arrayBuffer()), {
      contentType: first.type || "application/octet-stream",
      upsert: false,
    })
  if (error) {
    console.error("[pyq] storage upload failed:", error.message)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }

  const examType: ExamType = "OTHER"
  const paper = await prisma.pyqPaper.create({
    data: {
      userId: user.id,
      subjectId,
      title: safeName.replace(/\.[^.]+$/, "") || "Past paper",
      year,
      examType,
      fileUrl: path,
    },
  })

  // Dedupe: an identical question already stored bumps its frequency instead
  // of adding a duplicate row.
  const existing = await prisma.pyqQuestion.findMany({
    where: { paper: { userId: user.id } },
    select: { question: true, id: true, frequency: true },
  })
  const byText = new Map(
    existing.map((e) => [e.question.toLowerCase().trim(), e])
  )

  let created = 0
  for (const q of questions) {
    const key = q.question.toLowerCase().trim()
    const match = byText.get(key)
    // A match with an empty id is a question created earlier in THIS batch —
    // bumping its frequency would P2025 on id:"", so count it and move on.
    if (match && match.id) {
      await prisma.pyqQuestion.update({
        where: { id: match.id },
        data: { frequency: { increment: 1 } },
      })
    } else {
      try {
        const row = await prisma.pyqQuestion.create({
          data: {
            paperId: paper.id,
            question: q.question.trim(),
            topic: q.topic?.trim() || null,
          },
        })
        created++
        byText.set(key, { question: q.question, id: row.id, frequency: 1 })
      } catch {
        // A duplicate that raced past the map (or a constraint failure) must
        // not nuke the whole response — the paper + stored file exist already.
        continue
      }
    }
  }

  return NextResponse.json(
    {
      paperId: paper.id,
      title: paper.title,
      questionCount: questions.length,
      newQuestions: created,
    },
    { status: 201 }
  )
}
