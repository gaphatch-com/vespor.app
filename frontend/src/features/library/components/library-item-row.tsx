"use client"

import { RefreshCw, CheckCircle2, BookMarked } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import {
  useUpdateLibraryItem,
  type LibraryItem,
} from "@/features/library/hooks/use-library-items"
import {
  daysUntilDue,
  dueBadge,
  estimateFine,
  renewedDueDate,
  SOFT_RENEWAL_LIMIT,
  type DueBadge,
} from "@/features/library/library-items"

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

// The left edge of a borrowed row, tinted by urgency. Colour never carries the
// meaning alone — the countdown beside it says the same thing in words.
const RAIL_TONE: Record<DueBadge, string> = {
  overdue: "bg-critical",
  "due-soon": "bg-caution",
  ok: "bg-safe/50",
  wishlist: "bg-transparent",
  returned: "bg-transparent",
  lost: "bg-critical/40",
}

/** "Due in 3 days" beats "Due 12 Aug" — the reader shouldn't do the subtraction. */
function countdown(status: LibraryItem["status"], dueDate: string | null) {
  if (status !== "BORROWED" || !dueDate) return null
  const days = daysUntilDue(dueDate)
  if (days === 0) return "Due today"
  if (days === 1) return "Due tomorrow"
  if (days > 0) return `${days} days left`
  return days === -1 ? "1 day overdue" : `${Math.abs(days)} days overdue`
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
  const remaining = countdown(item.status, item.dueDate)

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
      className="pressable group flex cursor-pointer items-stretch gap-3 rounded-lg py-2.5 pl-0 pr-3 text-sm hover:bg-muted/60"
    >
      <span
        aria-hidden
        className={`w-[3px] shrink-0 rounded-full ${RAIL_TONE[badge]}`}
      />
      <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-foreground">{item.title}</p>
          {remaining ? (
            <span
              className={`font-display text-xs font-semibold tabular-nums ${
                badge === "overdue"
                  ? "text-critical"
                  : badge === "due-soon"
                    ? "text-caution"
                    : "text-muted-foreground"
              }`}
            >
              {remaining}
            </span>
          ) : (
            <Badge variant="outline" className="h-5 px-1.5 py-0">
              <StatusLamp tone={BADGE_TONE[badge]} label={BADGE_LABEL[badge]} />
            </Badge>
          )}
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
