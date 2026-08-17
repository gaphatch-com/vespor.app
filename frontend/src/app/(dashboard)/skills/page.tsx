"use client"

import { PageHeader } from "@/components/layout/page-header"
import { CertificationsPanel } from "@/features/skills/components/certifications-panel"
import { SkillsPanel } from "@/features/skills/components/skills-panel"

export default function SkillsPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Career · Skills"
        title="What you"
        accent="can do"
        subtitle="A running log of what you can do and what you've earned."
      />
      <SkillsPanel />
      <CertificationsPanel />
    </div>
  )
}
