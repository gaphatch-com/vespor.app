import { PageHeader } from "@/components/layout/page-header"
import { AiToolkitSection } from "@/components/study/ai-toolkit-section"
import { ContinueSection } from "@/components/study/continue-section"
import { FilesSection } from "@/components/study/files-section"
import { FocusSection } from "@/components/study/focus-section"
import { LibrarySection } from "@/components/study/library-section"
import { ReviewSection } from "@/components/study/review-section"
import { SharedNotesSection } from "@/components/study/shared-notes-section"

export default function StudyPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study hub"
        title="Study"
        accent="deeper"
        subtitle="Notes, decks, AI tools, and focus — one place."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <ContinueSection />
        <AiToolkitSection />
        <ReviewSection />
        <FocusSection />
        <SharedNotesSection />
        <LibrarySection />
        <FilesSection />
      </div>
    </div>
  )
}
