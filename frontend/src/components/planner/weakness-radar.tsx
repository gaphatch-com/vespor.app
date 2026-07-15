"use client"

import { useReducedMotion } from "framer-motion"
import { Target } from "lucide-react"
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { ListRow } from "@/components/shared/list-row"
import { MasteryRing } from "@/components/shared/mastery-ring"
import { useSubjects } from "@/hooks/use-subjects"

const MIN_RADAR_AXES = 3

/**
 * Weakness radar — a single-series `masteryScore` radar so low-mastery
 * subjects visibly dent inward, paired with the same data as a sorted
 * "weakest subjects" list per the dataviz skill's table-view relief rule
 * (a radar can mislead on its own; the list is the ground truth view).
 * Falls back to list-only below 3 subjects, since a radar needs ≥3 axes
 * to read as a shape rather than a line.
 */
export function WeaknessRadar() {
  const { data: subjects, isLoading } = useSubjects()
  const reduceMotion = useReducedMotion()

  const list = subjects ?? []
  const sorted = [...list].sort((a, b) => a.masteryScore - b.masteryScore)
  const canRadar = list.length >= MIN_RADAR_AXES
  const radarData = list.map((s) => ({
    subject: s.name,
    mastery: Math.round(s.masteryScore),
  }))

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-md lg:col-span-2" />
        <Skeleton className="h-80 rounded-md" />
      </div>
    )
  }

  if (list.length === 0) {
    return (
      <EmptyState
        icon={Target}
        title="No subjects yet"
        description="Add subjects to see where your mastery is strongest — and where it needs work."
      />
    )
  }

  return (
    <div className={canRadar ? "grid gap-4 lg:grid-cols-3" : "grid gap-4"}>
      {canRadar ? (
        <Panel
          title="WEAKNESS RADAR"
          scan
          className="lg:col-span-2"
          bodyClassName="flex flex-col gap-2"
        >
          <p className="text-xs text-muted-foreground">
            Mastery per subject — the dents are where to focus next.
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData} outerRadius="72%">
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={false}
                axisLine={false}
              />
              <Radar
                name="Mastery"
                dataKey="mastery"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary))"
                fillOpacity={0.22}
                strokeWidth={2}
                isAnimationActive={!reduceMotion}
                style={{
                  filter: "drop-shadow(0 0 6px hsl(var(--primary) / 0.5))",
                }}
              />
              <Tooltip
                cursor={{ stroke: "hsl(var(--border))" }}
                contentStyle={{
                  borderRadius: 6,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--card))",
                  fontSize: 12,
                  fontFamily: "var(--font-mono), ui-monospace, monospace",
                }}
                formatter={(value) => [`${value}%`, "Mastery"]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </Panel>
      ) : null}

      <Panel title="WEAKEST SUBJECTS" bodyClassName="p-0">
        {!canRadar ? (
          <p className="px-4 pt-4 text-xs text-muted-foreground">
            Add {MIN_RADAR_AXES - list.length} more subject
            {MIN_RADAR_AXES - list.length === 1 ? "" : "s"} to unlock the
            radar view.
          </p>
        ) : null}
        <div>
          {sorted.map((s, i) => (
            <ListRow
              key={s.id}
              index={i + 1}
              leading={
                <MasteryRing
                  percent={s.masteryScore}
                  color={s.color ?? "hsl(var(--primary))"}
                  size={28}
                />
              }
              title={s.name}
              trailing={
                <span className="readout text-xs font-semibold text-muted-foreground">
                  {Math.round(s.masteryScore)}%
                </span>
              }
            />
          ))}
        </div>
      </Panel>
    </div>
  )
}
