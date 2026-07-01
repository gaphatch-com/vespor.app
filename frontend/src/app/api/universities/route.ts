import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// Re-evaluate per request (don't cache the empty offline result into the build).
export const dynamic = "force-dynamic"

// University registry for onboarding. Returns [] until the DB is connected,
// so the onboarding UI degrades to free-text entry offline.
export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json([])
  }

  try {
    const universities = await prisma.university.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        shortName: true,
        city: true,
        state: true,
      },
    })
    return NextResponse.json(universities)
  } catch (err) {
    console.error("Failed to load universities:", err)
    return NextResponse.json([])
  }
}
