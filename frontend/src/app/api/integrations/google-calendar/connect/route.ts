import { NextResponse } from "next/server"
import {
  authorizationUrl,
  CALLBACK_PATH,
  newState,
  STATE_COOKIE,
  stateCookieValue,
} from "@/lib/integrations/google-calendar"
import { googleRouteUser } from "@/lib/integrations/google-calendar-route"

// GET — a plain link target: sends the student to Google's consent screen.
export async function GET(req: Request) {
  const auth = await googleRouteUser("write")
  if ("response" in auth) return auth.response

  const state = newState()
  const redirectUri = new URL(CALLBACK_PATH, req.url).toString()
  const res = NextResponse.redirect(authorizationUrl(redirectUri, state))
  res.cookies.set(STATE_COOKIE, stateCookieValue(auth.userId, state), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: CALLBACK_PATH,
    maxAge: 600,
  })
  return res
}
