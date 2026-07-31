export async function downloadResumePdf() {
  const res = await fetch("/api/resume/export/pdf")
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error || "Couldn't generate PDF")
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "resume.pdf"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function fmtMonth(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  })
}
