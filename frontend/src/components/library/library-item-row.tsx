"use client"

import { RefreshCw, CheckCircle2, BookMarked } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import {
  useUpdateLibraryItem,
  type LibraryItem,
} from "@/hooks/use-library-items"
import {
  dueBadge,
  estimateFine,
  renewedDueDate,
  SOFT_RENEWAL_LIMIT,
  type DueBadge,
} from "@/lib/library-items"

const BADGE_TONE: Record<DueBadge, LampTone> = {
  wishlist: "idle",
  returned: "safe",
  lost: "danger",
  overdue: "danger",
  "due-soon": "warn",
  ok: "safe",
}

const BADGE_LABEL: Record<DueBadge, string> = {
  wishlist: "Want to borrow",
  returned: "Returned",
  lost: "Lost",
  overdue: "Overdue",
  "due-soon": "Due soon",
  ok: "On time",
}

function formatDate(iso: string | null) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function LibraryItemRow({
  item,
  onEdit,
}: {
  item: LibraryItem
  onEdit: (item: LibraryItem) => void
}) {
  const update = useUpdateLibraryItem()
  const badge = dueBadge(item.status, item.dueDate)
  const fine = estimateFine(item.dueDate, item.fineRatePerDay, item.returnedDate)
  const due = formatDate(item.dueDate)

  async function onRenew(e: React.MouseEvent) {
    e.stopPropagation()
    if (!item.dueDate) return
    try {
      await update.mutateAsync({
        id: item.id,
        dueDate: renewedDueDate(item.dueDate).toISOString(),
        renewalCount: item.renewalCount + 1,
      })
      toast.success("Renewed for 14 more days")
    } catch {
      toast.error("Couldn't renew")
    }
  }

  async function onMarkReturned(e: React.MouseEvent) {
    e.stopPropagation()
    try {
      await update.mutateAsync({
        id: item.id,
        status: "RETURNED",
        returnedDate: new Date().toISOString(),
      })
      toast.success("Marked returned")
    } catch {
      toast.error("Couldn't update")
    }
  }

  return (
    <div
      onClick={() => onEdit(item)}
      className="pressable group flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/60"
    >
      <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-foreground">{item.title}</p>
          <Badge variant="outline" className="h-5 px-1.5 py-0">
            <StatusLamp tone={BADGE_TONE[badge]} label={BADGE_LABEL[badge]} />
          </Badge>
          {item.renewalCount > 0 ? (
            <span className="text-xs text-muted-foreground">
              Renewed {item.renewalCount}×
              {item.renewalCount >= SOFT_RENEWAL_LIMIT ? " (check if allowed)" : ""}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {item.author ?? "Unknown author"}
          {item.library ? ` · ${item.library}` : ""}
          {due ? ` · Due ${due}` : ""}
        </p>
        {fine > 0 ? (
          <p className="mt-1 text-xs font-medium text-destructive">
            Estimated fine: ₹{fine.toFixed(2)}
          </p>
        ) : null}
      </div>
      {item.status === "BORROWED" ? (
        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Button
            size="sm"
            variant="ghost"
            className="pressable h-7 px-2 text-xs"
            onClick={onRenew}
            title="Renew for 14 more days"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="pressable h-7 px-2 text-xs"
            onClick={onMarkReturned}
            title="Mark returned"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
