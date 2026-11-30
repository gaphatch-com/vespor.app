import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { groqConfigured, transcribeAudio } from "@/lib/ai/groq"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"

const MAX_AUDIO_BYTES = 50 * 1024 * 1024 // 50 MB per lecture

// POST /api/ai/transcribe — record a lecture, upload the audio, Whisper it.
// Multipart: file (m4a/mp3/wav), optional subjectId. Creates a Lecture row
// (+ sentence-level segments from the verbose transcription) and stores the
// audio under lectures/{userId}/ in the files bucket. Counts against the
// daily AI cap like any generation.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!groqConfigured()) {
    return NextResponse.json(
      { error: "Transcription isn't set up yet (missing key)." },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const burst = checkRateLimit(
    `${user.id}:ai:transcribe`,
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

  const file = form.get("file")
  const subjectIdRaw = form.get("subjectId")
  const subjectId =
    typeof subjectIdRaw === "string" && subjectIdRaw.length <= 100
      ? subjectIdRaw
      : null
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No audio provided" }, { status: 400 })
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Audio is too large (50 MB max per lecture)." },
      { status: 413 }
    )
  }
  if (!/^(audio|video)\//.test(file.type)) {
    return NextResponse.json(
      { error: "Please upload an audio file." },
      { status: 400 }
    )
  }

  // Ownership: if linking to a subject, it must belong to the current user.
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
  const usage = await logAiUsage(user.id, "transcribe", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  let result
  try {
    result = await transcribeAudio(file, file.type)
  } catch {
    return NextResponse.json(
      { error: "Transcription failed. Please try again." },
      { status: 502 }
    )
  }
  const text = (result.text ?? "").trim()
  if (!text) {
    return NextResponse.json(
      { error: "No speech found in that audio." },
      { status: 502 }
    )
  }

  // Best-effort token record — Whisper doesn't report prompt tokens, so we
  // count the transcript itself as a rough spend signal for the budget cap.
  await recordAiTokens(usage.id, Math.ceil(text.length / 4))

  // Store the audio + create the lecture row. Upload first (the row should
  // not point at a file that doesn't exist), then the row + segments.
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `lectures/${user.id}/${Date.now()}-${safeName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage.from("scholr-files").upload(path, buffer, {
    contentType: file.type || "audio/mpeg",
    upsert: false,
  })
  if (error) {
    console.error("[transcribe] storage upload failed:", error.message)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }

  const lecture = await prisma.lecture.create({
    data: {
      userId: user.id,
      subjectId,
      title: safeName.replace(/\.[^.]+$/, "") || "Lecture",
      audioUrl: path,
      transcript: text,
      duration: null,
    },
  })

  const segments = (result.segments ?? [])
    .filter((s) => s && typeof s.text === "string" && s.text.trim())
    .slice(0, 500)
  if (segments.length > 0) {
    await prisma.lectureSegment.createMany({
      data: segments.map((s) => ({
        lectureId: lecture.id,
        content: s.text.trim(),
        startTime: s.start,
        endTime: s.end,
      })),
    })
  }

  return NextResponse.json(
    {
      lectureId: lecture.id,
      title: lecture.title,
      transcript: text,
      segmentCount: segments.length,
    },
    { status: 201 }
  )
}
