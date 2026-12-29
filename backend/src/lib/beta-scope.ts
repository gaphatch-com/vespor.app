// File upload and AI study tools are out of the web beta. The code stays; this
// switch hides it. Set NEXT_PUBLIC_FILES_AND_AI=true to bring both back.
export function filesAndAiEnabled() {
  return process.env.NEXT_PUBLIC_FILES_AND_AI === "true"
}

// Every AI route, and every route that accepts an uploaded file.
const BLOCKED_ANY_METHOD = /^\/api\/ai(\/|$)/
const BLOCKED_POST = /^\/api\/(files|community|pyq\/papers|pyq\/generate)\/?$/

export function blockedInBeta(pathname: string, method: string) {
  if (filesAndAiEnabled()) return false
  if (BLOCKED_ANY_METHOD.test(pathname)) return true
  return method === "POST" && BLOCKED_POST.test(pathname)
}
