"use client"

import { Award } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { AddCertForm } from "@/features/skills/components/add-cert-form"
import { CertRow } from "@/features/skills/components/cert-row"
import { STATUS_ORDER } from "@/features/skills/components/cert-format"
import { useCertifications } from "@/features/skills/hooks/use-certifications"

export function CertificationsPanel() {
  const {
    data: certs,
    isPending,
    isError,
    degraded,
    refetch,
  } = useCertifications()

  // Expiring first, then valid/undated, expired last — the ones that need a
  // renewal click shouldn't be buried under the ones that don't.
  const sorted = certs
    ? [...certs].sort(
        (a, b) =>
          STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
      )
    : certs

  return (
    <Panel
      title="Certifications"
      headerRight={<Award className="h-4 w-4 text-muted-foreground" />}
      bodyClassName="p-4"
    >
      <div className="flex flex-col gap-4">
        <AddCertForm />

        <div className="border-t border-border pt-3">
          {isPending ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ) : isError || degraded ? (
            <ErrorCard onRetry={() => void refetch()} />
          ) : !certs?.length ? (
            <EmptyState
              icon={Award}
              title="No certifications yet"
              description="Log completed courses, workshops, or credentials here."
            />
          ) : (
            <ul>
              {sorted?.map((c) => (
                <li key={c.id}>
                  <CertRow cert={c} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  )
}
