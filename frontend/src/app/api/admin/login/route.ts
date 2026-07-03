import { NextResponse } from "next/server"
import {
  ADMIN_COOKIE,
  adminConfigured,
  adminSessionToken,
  verifyAdminSecret,
} from "@/lib/admin-auth"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { error: "Admin access is not configured (set ADMIN_SECRET)" },
      { status: 503 }
    )
  }

  let body: { secret?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  if (!verifyAdminSecret(body.secret || "")) {
    // Small fixed delay to blunt brute-force attempts.
    await new Promise((r) => setTimeout(r, 500))
    return NextResponse.json({ error: "Wrong password" }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, adminSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
  return res
}
