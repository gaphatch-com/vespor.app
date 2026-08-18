"use client"

import { useRef, useState } from "react"
import { Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  useCommitImport,
  usePreviewImport,
  type PreviewResult,
} from "@/features/marks/hooks/use-marks"
import { MAX_CSV_BYTES, SAMPLE_CSV } from "@/features/marks/import-marks"

// CSV import with a mandatory preview.
//
// Nothing is written until the student has seen, row by row, what will be
// created and what will be skipped and why. The Import button stays disabled
// until at least one row is valid. The commit re-parses the same raw text
// server-side, so what is approved is exactly what is written.

export function ImportMarks() {
  const [open, setOpen] = useState(false)
  const [csv, setCsv] = useState("")
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const runPreview = usePreviewImport()
  const commit = useCommitImport()

  const plan = preview?.plan ?? null
  const okRows = plan?.rows.filter((r) => r.ok) ?? []
  const badRows = plan?.rows.filter((r) => !r.ok) ?? []

  async function check(text: string) {
    if (!text.trim()) {
      setPreview(null)
      return
    }
    try {
      setPreview(await runPreview.mutateAsync(text))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read that")
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_CSV_BYTES) {
      toast.error("That file is too large — 1 MB maximum")
      return
    }
    const text = await file.text()
    setCsv(text)
    await check(text)
  }

  async function runImport() {
    try {
      const res = await commit.mutateAsync(csv)
      if (!res.ok) {
        toast.error(res.message ?? "Nothing valid to import")
        return
      }
      toast.success(
        `${res.imported} imported${res.skipped > 0 ? ` · ${res.skipped} skipped` : ""}`
      )
      setOpen(false)
      setCsv("")
      setPreview(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Upload className="mr-1.5 h-4 w-4" />
          Import CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import marks</DialogTitle>
          <DialogDescription>
            Paste a CSV or pick a file. Nothing is saved until you have seen
            what it will do.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <textarea
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            onBlur={() => check(csv)}
            rows={6}
            spellCheck={false}
            aria-label="CSV contents"
            placeholder={SAMPLE_CSV}
            className="w-full rounded-md border border-border bg-card p-3 font-mono text-xs text-foreground outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={onFile}
              className="hidden"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              Choose file
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCsv(SAMPLE_CSV)
                check(SAMPLE_CSV)
              }}
            >
              Use the example
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!csv.trim()}
              loading={runPreview.isPending}
              onClick={() => check(csv)}
            >
              {runPreview.isPending ? "Checking…" : "Check"}
            </Button>
          </div>

          {plan?.headerError ? (
            <p
              role="alert"
              className="rounded-md border border-critical/30 bg-critical/10 px-3 py-2 text-sm text-critical"
            >
              {plan.headerError}
            </p>
          ) : null}

          {plan && !plan.headerError ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                {plan.mode === "grades" ? "Final grades" : "Assessments"} ·{" "}
                {okRows.length} ready
                {badRows.length > 0 ? ` · ${badRows.length} skipped` : ""}
              </p>
              <ul className="max-h-64 overflow-y-auto rounded-md border border-border text-xs">
                {plan.rows.map((r) => (
                  <li
                    key={r.line}
                    className="border-b border-border px-3 py-1.5 last:border-b-0"
                  >
                    {r.ok ? (
                      <span className="text-foreground">
                        {r.row.kind === "grade"
                          ? `${r.row.subjectName} · grade ${r.row.gradeLetter} (${r.row.gradeValue})`
                          : `${r.row.subjectName} · ${r.row.title} · ${
                              r.row.marksObtained ?? "—"
                            }/${r.row.maxMarks}`}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        <span className="text-critical">
                          Line {r.line}: {r.reason}
                        </span>
                        <br />
                        <span className="font-mono">{r.raw}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Said before they approve, not after: the commit is one
              transaction, so an oversized file is refused whole. */}
          {preview?.tooManyRows ? (
            <p
              role="alert"
              className="rounded-md border border-caution/30 bg-caution/10 px-3 py-2 text-sm text-caution"
            >
              {okRows.length} valid rows — {preview.maxRows} is the most one
              import can take. Split the file and run the parts in turn.
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={
                okRows.length === 0 ||
                preview?.tooManyRows === true ||
                commit.isPending
              }
              onClick={runImport}
            >
              {commit.isPending
                ? "Importing…"
                : `Import ${okRows.length || ""}`.trim()}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
