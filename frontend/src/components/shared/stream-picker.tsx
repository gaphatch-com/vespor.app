"use client"

import { Briefcase, Check, Cpu, Sparkles, Stethoscope } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type StreamValue = "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER"

export const STREAMS: {
  value: StreamValue
  label: string
  desc: string
  icon: typeof Cpu
  enabled: boolean
}[] = [
  {
    value: "ENGINEERING",
    label: "Engineering",
    desc: "B.Tech, B.E., diploma",
    icon: Cpu,
    enabled: true,
  },
  {
    value: "MEDICAL",
    label: "Medical",
    desc: "MBBS, BDS, nursing & allied health",
    icon: Stethoscope,
    enabled: true,
  },
  {
    value: "COMMERCE",
    label: "Commerce",
    desc: "B.Com, BBA, CA",
    icon: Briefcase,
    enabled: false,
  },
  {
    value: "OTHER",
    label: "Other",
    desc: "Arts, science, everything else",
    icon: Sparkles,
    enabled: true,
  },
]

export function StreamPicker({
  value,
  onSelect,
  disabled = false,
}: {
  value: StreamValue | null
  onSelect: (stream: StreamValue) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      {STREAMS.map((s) => {
        const Icon = s.icon
        const selected = value === s.value
        return (
          <button
            key={s.value}
            type="button"
            disabled={disabled || !s.enabled}
            onClick={() => s.enabled && onSelect(s.value)}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
              selected
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted",
              !s.enabled && "cursor-not-allowed opacity-60"
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Icon className="h-5 w-5 text-foreground" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                {s.label}
                {!s.enabled && <Badge variant="secondary">Soon</Badge>}
              </div>
              <div className="text-xs text-muted-foreground">{s.desc}</div>
            </div>
            {selected && <Check className="h-5 w-5 text-primary" />}
          </button>
        )
      })}
    </div>
  )
}
