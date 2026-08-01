"use client"

import { useState } from "react"
import { Flag } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useReportContent } from "@/hooks/use-forum"
import { fieldClass } from "@/lib/field"

const REASONS = [
  { key: "SPAM", label: "Spam or advertising" },
  { key: "HARASSMENT", label: "Harassment or abuse" },
  { key: "COPYRIGHT", label: "Copyright or piracy" },
  { key: "OFF_TOPIC", label: "Off topic" },
  { key: "OTHER", label: "Something else" },
] as const

/**
 * Available to every plan, deliberately. /terms §8 has always reserved the
 * right to remove content; this is the first build in which a student can
 * actually say what needs removing.
 */
export function ReportButton({
  postId,
  replyId,
  fileId,
}: {
  postId?: string
  replyId?: string
  fileId?: string
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] =
    useState<(typeof REASONS)[number]["key"]>("SPAM")
  const [detail, setDetail] = useState("")
  const report = useReportContent()

  async function submit() {
    try {
      await report.mutateAsync({
        postId,
        replyId,
        fileId,
        reason,
        detail: detail.trim() || undefined,
      })
      setOpen(false)
      setDetail("")
      // Deliberately does not say whether this was the first report — that
      // would leak how many other people flagged the same thing.
      toast.success("Reported. Thanks — we'll take a look.")
    } catch {
      toast.error("Couldn't send that report. Try again.")
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Report this"
        className="rounded p-1 text-muted-foreground transition hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Flag aria-hidden className="h-3.5 w-3.5" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-reason" className="label-mono">
                Reason
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) =>
                  setReason(e.target.value as (typeof REASONS)[number]["key"])
                }
                className={fieldClass}
              >
                {REASONS.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-detail" className="label-mono">
                Anything else (optional)
              </label>
              <textarea
                id="report-detail"
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                rows={3}
                maxLength={1000}
                className={fieldClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
                disabled={report.isPending}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={submit}
                disabled={report.isPending}
              >
                {report.isPending ? "Sending…" : "Report"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
