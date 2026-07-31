"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Award, Sparkles } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { EmptyState } from "@/components/shared/async-states"
import { useCertifications } from "@/hooks/use-certifications"
import { useSkills } from "@/hooks/use-skills"

/**
 * Read-only — skills and certifications are managed on /skills. This card is
 * also where Career's cross-links live, because the destination has no hub
 * page: /resume IS the Career landing surface.
 */
export function SkillsSummary() {
  const router = useRouter()
  const { data: skills } = useSkills()
  const { data: certs } = useCertifications()
  const hasAny = (skills?.length ?? 0) > 0 || (certs?.length ?? 0) > 0

  return (
    <Panel
      title="Skills & certifications"
      headerRight={<Award className="h-4 w-4 text-muted-foreground" />}
      bodyClassName="p-4"
    >
      {!hasAny ? (
        <div className="flex flex-col gap-3">
          <EmptyState
            icon={Sparkles}
            title="Nothing logged yet"
            description="Add skills and certifications and they'll be pulled into your resume automatically."
            action={{
              label: "Go to Skills",
              // Was `window.location.href = "/skills"` — a full document
              // reload that threw away the React tree and the query cache to
              // move between two pages of the same destination.
              onClick: () => router.push("/skills"),
            }}
          />
          <p className="text-sm text-muted-foreground">
            Tracking applications?{" "}
            <Link href="/placements" className="text-primary hover:underline">
              Placements
            </Link>{" "}
            keeps every company and stage in one board.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-muted-foreground">
            Pulled in automatically from{" "}
            <Link href="/skills" className="text-primary hover:underline">
              your Skills page
            </Link>{" "}
            — {skills?.length ?? 0} skill
            {(skills?.length ?? 0) === 1 ? "" : "s"}, {certs?.length ?? 0}{" "}
            certification{(certs?.length ?? 0) === 1 ? "" : "s"}.
          </p>
          <p className="text-muted-foreground">
            Tracking applications?{" "}
            <Link href="/placements" className="text-primary hover:underline">
              Placements
            </Link>{" "}
            keeps every company and stage in one board.
          </p>
        </div>
      )}
    </Panel>
  )
}
