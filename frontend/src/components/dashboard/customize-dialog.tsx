"use client"

import { useEffect, useState } from "react"
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useSaveDashboardLayout } from "@/hooks/use-dashboard-layout"
import {
  DASHBOARD_WIDGET_LABELS,
  DEFAULT_LAYOUT,
  type LayoutEntry,
} from "@/lib/dashboard-widgets"

export function CustomizeDashboardDialog({
  open,
  onOpenChange,
  layout,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  layout: LayoutEntry[]
}) {
  const save = useSaveDashboardLayout()
  const [draft, setDraft] = useState<LayoutEntry[]>(layout)

  // Re-seed the draft every time the dialog opens with whatever's currently
  // saved, so a cancel never leaves stale edits sitting around for next time.
  useEffect(() => {
    if (open) setDraft(layout)
  }, [open, layout])

  function move(index: number, dir: -1 | 1) {
    const next = [...draft]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setDraft(next)
  }

  function toggleVisible(index: number) {
    const next = [...draft]
    next[index] = { ...next[index], visible: !next[index].visible }
    setDraft(next)
  }

  function resetToDefault() {
    setDraft(DEFAULT_LAYOUT)
  }

  async function onSave() {
    const withOrder = draft.map((w, i) => ({ ...w, order: i }))
    try {
      await save.mutateAsync(withOrder)
      toast.success("Dashboard layout saved")
      onOpenChange(false)
    } catch {
      toast.error("Couldn't save layout")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Customize dashboard</DialogTitle>
        </DialogHeader>

        <p className="text-xs text-muted-foreground">
          Reorder sections or hide the ones you don&apos;t use. Changes apply
          after
          you save.
        </p>

        <ul className="flex flex-col gap-1">
          {draft.map((w, i) => (
            <li
              key={w.key}
              className={`flex items-center gap-2 rounded-lg border border-border px-3 py-2 ${
                w.visible ? "" : "opacity-50"
              }`}
            >
              <Checkbox
                checked={w.visible}
                onCheckedChange={() => toggleVisible(i)}
                aria-label={`Show ${DASHBOARD_WIDGET_LABELS[w.key]}`}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {DASHBOARD_WIDGET_LABELS[w.key]}
              </span>
              <div className="flex shrink-0 gap-0.5">
                <Button
                  size="sm"
                  variant="ghost"
                  className="pressable h-7 w-7 p-0"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label="Move up"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="pressable h-7 w-7 p-0"
                  onClick={() => move(i, 1)}
                  disabled={i === draft.length - 1}
                  aria-label="Move down"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={resetToDefault}
            disabled={save.isPending}
            className="pressable text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to default
          </Button>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={save.isPending}
              className="pressable"
            >
              Cancel
            </Button>
            <Button onClick={onSave} disabled={save.isPending} className="pressable">
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
