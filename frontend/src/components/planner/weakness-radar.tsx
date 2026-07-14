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
import { NotchCard } from "@/components/ui/notch-card"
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
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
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
        <NotchCard className="warm-shadow p-5 lg:col-span-2">
          <h2 className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
            Weakness radar
          </h2>
          <p className="mb-2 text-xs text-muted-foreground">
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
                fillOpacity={0.18}
                strokeWidth={2}
                isAnimationActive={!reduceMotion}
              />
              <Tooltip
                cursor={{ stroke: "hsl(var(--border))" }}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid hsl(var(--border))",
                  fontSize: 12,
                }}
                formatter={(value) => [`${value}%`, "Mastery"]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </NotchCard>
      ) : null}

      <NotchCard className="warm-shadow p-5">
        <h2 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
          Weakest subjects
        </h2>
        {!canRadar ? (
          <p className="mb-3 text-xs text-muted-foreground">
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
                  color={s.color ?? "#C96442"}
                  size={28}
                />
              }
              title={s.name}
              trailing={
                <span className="font-mono text-xs font-semibold text-muted-foreground">
                  {Math.round(s.masteryScore)}%
                </span>
              }
            />
          ))}
        </div>
      </NotchCard>
    </div>
  )
}
