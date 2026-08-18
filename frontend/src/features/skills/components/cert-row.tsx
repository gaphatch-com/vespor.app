"use client"

import { Award, ExternalLink, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { StatusLamp } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  STATUS_LABEL,
  STATUS_TONE,
  daysUntil,
  formatDate,
} from "@/features/skills/components/cert-format"
import {
  useDeleteCertification,
  type Certification,
} from "@/features/skills/hooks/use-certifications"

export function CertRow({ cert }: { cert: Certification }) {
  const del = useDeleteCertification()
  const confirm = useConfirm()

  async function remove() {
    const ok = await confirm({
      title: "Delete this certification?",
      description: `"${cert.name}" will be removed from your log.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(cert.id)
    } catch {
      toast.error("Couldn't delete certification")
    }
  }

  const issued = formatDate(cert.issueDate)
  const expires = formatDate(cert.expiryDate)
  // Days-left reads faster than a date, same reasoning as /library's
  // countdown rail — and it's the reason this row would need attention at all.
  const days = cert.status === "expiring" ? daysUntil(cert.expiryDate) : null
  const statusLabel =
    days !== null
      ? days <= 0
        ? "Expires today"
        : `Expires in ${days}d`
      : STATUS_LABEL[cert.status]

  return (
    <div className="group flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/60">
      <Award className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-foreground">{cert.name}</p>
          <Badge variant="outline" className="h-5 px-1.5 py-0">
            <StatusLamp tone={STATUS_TONE[cert.status]} label={statusLabel} />
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {cert.issuer ?? "Unlisted issuer"}
          {issued ? ` · Issued ${issued}` : ""}
          {expires ? ` · Expires ${expires}` : ""}
        </p>
        {cert.credentialUrl ? (
          <a
            href={cert.credentialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View credential
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>
      <button
        type="button"
        onClick={remove}
        aria-label="Delete certification"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
