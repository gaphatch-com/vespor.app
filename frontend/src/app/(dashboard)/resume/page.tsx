"use client"

import { useState } from "react"
import { Download, FileText } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { EducationSection } from "@/features/resume/components/education-section"
import { ExperienceSection } from "@/features/resume/components/experience-section"
import { ProfileForm } from "@/features/resume/components/profile-form"
import { ProjectsSection } from "@/features/resume/components/projects-section"
import { ResumeProgress } from "@/features/resume/components/resume-progress"
import { SkillsSummary } from "@/features/resume/components/skills-summary"
import { downloadResumePdf } from "@/features/resume/components/resume-pdf"

export default function ResumePage() {
  const [downloading, setDownloading] = useState(false)
  // The toast vanishes; a student who stepped away cannot tell whether the
  // last export failed or silently succeeded. This line persists the answer.
  const [exportError, setExportError] = useState<string | null>(null)

  async function handleDownload() {
    setDownloading(true)
    setExportError(null)
    try {
      await downloadResumePdf()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Couldn't download PDF"
      setExportError(message)
      toast.error(message)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Career · Resume"
        title="A resume"
        accent="worth sending"
        subtitle="Fill this in once — export an ATS-friendly PDF whenever you need it."
        actions={
          <Button
            type="button"
            className="pressable"
            disabled={downloading}
            onClick={handleDownload}
          >
            <Download className="h-4 w-4" />
            {downloading ? "Generating..." : "Download PDF"}
          </Button>
        }
      />

      {exportError ? (
        <p role="alert" className="text-sm text-critical">
          {exportError} — try again, or check that your profile has a name and
          email.
        </p>
      ) : null}

      <ResumeProgress />

      <div id="profile" className="scroll-mt-24">
        <Panel
          title="Profile"
          headerRight={<FileText className="h-4 w-4 text-muted-foreground" />}
          bodyClassName="p-4"
        >
          <ProfileForm />
        </Panel>
      </div>

      <div id="education" className="scroll-mt-24">
        <EducationSection />
      </div>
      <div id="experience" className="scroll-mt-24">
        <ExperienceSection />
      </div>
      <div id="projects" className="scroll-mt-24">
        <ProjectsSection />
      </div>
      <div id="skills" className="scroll-mt-24">
        <SkillsSummary />
      </div>
    </div>
  )
}
