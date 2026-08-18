import { NextResponse } from "next/server"
import { renderToBuffer } from "@react-pdf/renderer"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { certStatus } from "@/features/skills/certifications"
import { ResumePdfDocument } from "@/features/resume/resume-pdf"

// @react-pdf/renderer uses Node Buffer/stream internals — this route must run
// on the Node runtime, not Edge.
export const runtime = "nodejs"

// GET /api/resume/export/pdf — renders the signed-in user's resume data to a
// real PDF (selectable text, not an image) and returns it as a download.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:resume-export:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const [profile, education, experience, projects, skills, certifications] =
    await Promise.all([
      prisma.resumeProfile.findUnique({ where: { userId } }),
      prisma.resumeEducation.findMany({
        where: { userId },
        orderBy: { order: "asc" },
      }),
      prisma.resumeExperience.findMany({
        where: { userId },
        orderBy: { order: "asc" },
      }),
      prisma.resumeProject.findMany({
        where: { userId },
        orderBy: { order: "asc" },
      }),
      prisma.skill.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.certification.findMany({
        where: { userId },
        orderBy: { expiryDate: "asc" },
      }),
    ])

  if (!profile && education.length === 0 && experience.length === 0) {
    return NextResponse.json(
      { error: "Fill in your profile and at least one section first." },
      { status: 400 }
    )
  }

  const buffer = await renderToBuffer(
    ResumePdfDocument({
      profile,
      education: education.map((e) => ({
        institution: e.institution,
        degree: e.degree,
        fieldOfStudy: e.fieldOfStudy,
        startDate: e.startDate?.toISOString() ?? null,
        endDate: e.endDate?.toISOString() ?? null,
        gpa: e.gpa,
      })),
      experience: experience.map((e) => ({
        company: e.company,
        title: e.title,
        location: e.location,
        startDate: e.startDate?.toISOString() ?? null,
        endDate: e.endDate?.toISOString() ?? null,
        current: e.current,
        bullets: e.bullets,
      })),
      projects: projects.map((p) => ({
        name: p.name,
        description: p.description,
        techStack: p.techStack,
        link: p.link,
      })),
      skills: skills.map((s) => ({ name: s.name, level: s.level })),
      certifications: certifications.map((c) => ({
        name: c.name,
        issuer: c.issuer,
        status: certStatus(c.expiryDate),
      })),
    })
  )

  // Buffer is not a valid BodyInit, and neither is a view over buffer.buffer
  // (that's ArrayBufferLike, not ArrayBuffer). Copying gives a fresh
  // ArrayBuffer of exactly byteLength, which also avoids Buffer's shared pool.
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="resume.pdf"',
    },
  })
}
