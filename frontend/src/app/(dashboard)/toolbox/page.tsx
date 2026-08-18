"use client"

import { useState, type ComponentType } from "react"
import { Binary, CircuitBoard, Ruler, Sigma, Hash } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AsciiTable } from "@/features/study/components/ascii-table"
import { BigO } from "@/features/study/components/big-o"
import { Resistor } from "@/features/study/components/resistor"
import { SiPrefixes } from "@/features/study/components/si-prefixes"
import { UnitConverter } from "@/features/study/components/unit-converter"

type ToolKey = "ascii" | "big-o" | "resistor" | "si" | "units"

const TOOL_COMPONENTS: Record<ToolKey, ComponentType> = {
  ascii: AsciiTable,
  "big-o": BigO,
  resistor: Resistor,
  si: SiPrefixes,
  units: UnitConverter,
}

const TOOLS: {
  key: ToolKey
  label: string
  title: string
  /** What the reference actually holds — read once, not re-derived per tab. */
  caption: string
  icon: typeof Binary
}[] = [
  {
    key: "ascii",
    label: "ASCII",
    title: "ASCII table",
    caption: "Every printable code, searchable by character, decimal, or hex.",
    icon: Binary,
  },
  {
    key: "big-o",
    label: "Big-O",
    title: "Big-O complexity",
    caption:
      "Seven complexity classes, constant through factorial, with examples.",
    icon: Sigma,
  },
  {
    key: "resistor",
    label: "Resistor",
    title: "Resistor color code",
    caption: "4-band color code, decoded to resistance and tolerance.",
    icon: CircuitBoard,
  },
  {
    key: "si",
    label: "SI",
    title: "SI prefixes",
    caption: "Metric prefixes from yotta to yocto, with their power-of-ten.",
    icon: Hash,
  },
  {
    key: "units",
    label: "Units",
    title: "Unit converter",
    caption: "Convert between length, mass, and data units.",
    icon: Ruler,
  },
]

export default function ToolboxPage() {
  const [active, setActive] = useState<ToolKey>("ascii")
  const current = TOOLS.find((t) => t.key === active) ?? TOOLS[0]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Toolbox"
        title="Toolbox"
        accent="at hand"
        subtitle="Quick engineering references — no lookups, no leaving the app."
      />

      <Tabs
        value={active}
        onValueChange={(v) => setActive(v as ToolKey)}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-5">
          {TOOLS.map((t) => {
            const Icon = t.icon
            return (
              <TabsTrigger
                key={t.key}
                value={t.key}
                className="min-w-0 gap-1 px-1.5"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.06em]">
                  {t.label}
                </span>
              </TabsTrigger>
            )
          })}
        </TabsList>

        {/* The readout line: names what the selected reference actually
            holds, in the same mono instrument-label voice as the tab
            strip and PageHeader eyebrow above — a toolbox reads its own
            dial before you touch it. */}
        <p className="mt-3 px-1 font-mono text-[11px] text-muted-foreground/80">
          {current.caption}
        </p>

        {TOOLS.map((t) => {
          const Comp = TOOL_COMPONENTS[t.key]
          return (
            <TabsContent key={t.key} value={t.key} className="mt-3">
              <Panel title={t.title} bodyClassName="pt-5">
                <Comp />
              </Panel>
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
