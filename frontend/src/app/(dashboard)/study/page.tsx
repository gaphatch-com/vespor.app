import { PageHeader } from "@/components/layout/page-header"
import { SectionEyebrow } from "@/components/dashboard/section-eyebrow"
import { AiToolkitSection } from "@/components/study/ai-toolkit-section"
import { ContinueSection } from "@/components/study/continue-section"
import { FilesSection } from "@/components/study/files-section"
import { FocusSection } from "@/components/study/focus-section"
import { LibrarySection } from "@/components/study/library-section"
import { ReviewSection } from "@/components/study/review-section"
import { SharedNotesSection } from "@/components/study/shared-notes-section"

// Same three-tier read as the Today screen (dashboard/page.tsx): a uniform
// grid of equal-weight cards has no focal point, so hierarchy comes from
// tiers instead — one lead section, a "do this now" pair, and a browsing
// shelf behind a hairline. Continue is the sole focal point (what you were
// just doing); Review + Focus are the two things with live state pulling
// you back today (a due count, a running timer); the rest is reference
// space you open when you go looking, not when something's pulling at you.

export default function StudyPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study hub"
        title="Study"
        accent="deeper"
        subtitle="Notes, decks, AI tools, and focus — one place."
      />

      <ContinueSection />

      <div className="flex flex-col gap-3">
        <SectionEyebrow>Study now</SectionEyebrow>
        <div className="grid gap-4 md:grid-cols-2">
          <ReviewSection />
          <FocusSection />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <SectionEyebrow>Also in your study space</SectionEyebrow>
        <div className="grid gap-4 md:grid-cols-2">
          <AiToolkitSection />
          <SharedNotesSection />
          <LibrarySection />
          <FilesSection />
        </div>
      </div>
    </div>
  )
}
