import { NextResponse, type NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  CALLBACK_PATH,
  encryptToken,
  exchangeCode,
  GOOGLE_PROVIDER,
  STATE_COOKIE,
  validState,
} from "@/lib/integrations/google-calendar"
import { googleRouteUser } from "@/lib/integrations/google-calendar-route"

// GET — Google redirects here with ?code&state, or ?error&state.
export async function GET(req: NextRequest) {
  const auth = await googleRouteUser("write")
  if ("response" in auth) return auth.response

  const params = req.nextUrl.searchParams
  const done = (result: "connected" | "failed") => {
    const res = NextResponse.redirect(
      new URL(`/workspace?google=${result}`, req.url)
    )
    res.cookies.set(STATE_COOKIE, "", { path: CALLBACK_PATH, maxAge: 0 })
    return res
  }

  const cookie = req.cookies.get(STATE_COOKIE)?.value
  if (!validState(cookie, params.get("state"), auth.userId)) {
    return done("failed")
  }
  const code = params.get("code")
  if (!code || code.length > 2000) return done("failed")

  try {
    const token = await exchangeCode(
      code,
      new URL(CALLBACK_PATH, req.url).toString()
    )
    if (!token) return done("failed")
    const refreshToken = encryptToken(token, auth.userId)
    await prisma.integration.upsert({
      where: {
        userId_provider: { userId: auth.userId, provider: GOOGLE_PROVIDER },
      },
      update: { refreshToken },
      create: {
        userId: auth.userId,
        provider: GOOGLE_PROVIDER,
        refreshToken,
      },
    })
  } catch (err) {
    console.error("[google-calendar] connect failed:", err)
    return done("failed")
  }
  return done("connected")
}
