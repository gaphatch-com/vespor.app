import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const RequestBody = z
  .object({
    email: z.string().trim().email().max(300),
  })
  .strict()

// POST /api/friends/request — send a friend request by email. If the other
// person already sent one to us, this accepts it instead of creating a
// second, mirrored pending row — the friend-request equivalent of two people
// reaching for the same door at once.
export async function POST(req: Request) {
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
    `${user.id}:friends:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = RequestBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }

  const email = parsed.data.email.trim().toLowerCase()
  if (email === user.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You can't friend yourself" },
      { status: 400 }
    )
  }
  const target = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  // Uniform answer whether or not the address has an account. Distinguishing
  // 404 "no Vespor account" from 201 turned this into an oracle: any signed-in
  // student could test arbitrary email addresses for membership, one request at
  // a time, and learn who is on the platform. Same reason a password-reset form
  // says "if that address exists, we've sent a link".
  //
  // The cost is that a typo'd address looks successful. The UI wording carries
  // that ("if they have a Vespor account, they'll see it") rather than claiming
  // delivery we cannot confirm.
  if (!target) {
    return NextResponse.json({ ok: true }, { status: 202 })
  }

  // Did they already request us? Accept it rather than creating a duplicate.
  const reverse = await prisma.friendship.findUnique({
    where: { requesterId_addresseeId: { requesterId: target.id, addresseeId: user.id } },
  })
  if (reverse) {
    if (reverse.status === "ACCEPTED") {
      return NextResponse.json({ error: "Already friends" }, { status: 409 })
    }
    const accepted = await prisma.friendship.update({
      where: { id: reverse.id },
      data: { status: "ACCEPTED" },
    })
    return NextResponse.json(accepted)
  }

  try {
    const friendship = await prisma.friendship.create({
      data: { requesterId: user.id, addresseeId: target.id },
    })
    return NextResponse.json(friendship, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Already sent or already friends" },
      { status: 409 }
    )
  }
}
