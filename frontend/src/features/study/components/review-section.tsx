"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useReviewQueue } from "@/features/ai/hooks/use-review"

export function ReviewSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useReviewQueue()
  const due = data?.length ?? 0

  return (
    <HubSection title="Review queue" href="/review" linkLabel="Review">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : due === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All caught up"
          description="No cards due right now — make more from your notes."
          action={{
            label: "Make flashcards",
            onClick: () => router.push("/ai"),
          }}
        />
      ) : (
        <div className="flex h-full flex-col items-start justify-between gap-4">
          <div>
            <p className="readout font-display text-4xl font-semibold tracking-tight text-foreground">
              {due}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {due === 1
                ? "card is due for review."
                : "cards are due for review."}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/review">Start reviewing</Link>
          </Button>
        </div>
      )}
    </HubSection>
  )
}
