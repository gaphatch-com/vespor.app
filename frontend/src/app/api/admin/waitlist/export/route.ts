import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isAdminSession } from "@/lib/admin-auth"

export const dynamic = "force-dynamic"

function csvCell(v: string | null) {
  const s = v ?? ""
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET() {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const entries = await prisma.waitlistEntry.findMany({
      orderBy: { createdAt: "asc" },
    })
    const rows = [
      "email,stream,college,source,created_at",
      ...entries.map((e) =>
        [
          csvCell(e.email),
          csvCell(e.stream),
          csvCell(e.college),
          csvCell(e.source),
          e.createdAt.toISOString(),
        ].join(",")
      ),
    ]
    return new NextResponse(rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="scholr-waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch (err) {
    console.error("Waitlist export failed:", err)
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}
