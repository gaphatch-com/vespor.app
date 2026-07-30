"use client"

import { useState } from "react"
import { Award, ExternalLink, Plus, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  useSkills,
  useCreateSkill,
  useUpdateSkill,
  useDeleteSkill,
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
  type SkillLevel,
  type Skill,
} from "@/hooks/use-skills"
import {
  useCertifications,
  useCreateCertification,
  useDeleteCertification,
  type Certification,
} from "@/hooks/use-certifications"
import type { CertStatus } from "@/lib/certifications"

const STATUS_TONE: Record<CertStatus, LampTone> = {
  valid: "safe",
  expiring: "warn",
  expired: "danger",
  none: "idle",
}

const STATUS_LABEL: Record<CertStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "Expired",
  none: "No expiry",
}

function formatDate(iso: string | null) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

// ── Skills ───────────────────────────────────────────────────────────────

function SkillChip({ skill }: { skill: Skill }) {
  const update = useUpdateSkill()
  const del = useDeleteSkill()
  const confirm = useConfirm()

  async function remove() {
    const ok = await confirm({
      title: "Remove this skill?",
      description: `"${skill.name}" will be removed from your log.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(skill.id)
    } catch {
      toast.error("Couldn't remove skill")
    }
  }

  return (
    <div className="panel tick-corners group flex items-center gap-2 rounded-md py-1.5 pl-3 pr-2">
      <span className="text-sm font-medium text-foreground">{skill.name}</span>
      <Select
        value={skill.level}
        onValueChange={(v) =>
          update.mutate({ id: skill.id, level: v as SkillLevel })
        }
      >
        <SelectTrigger className="h-6 w-auto gap-1 border-none bg-transparent px-1.5 py-0 text-xs shadow-none focus:ring-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SKILL_LEVELS.map((l) => (
            <SelectItem key={l} value={l}>
              {SKILL_LEVEL_LABELS[l]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        onClick={remove}
        aria-label="Remove skill"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function SkillsPanel() {
  const { data: skills, isLoading } = useSkills()
  const create = useCreateSkill()
  const [name, setName] = useState("")

  async function submit() {
    if (!name.trim()) return
    try {
      await create.mutateAsync({ name: name.trim() })
      setName("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add skill")
    }
  }

  return (
    <Panel
      title="Skills"
      headerRight={<Sparkles className="h-4 w-4 text-muted-foreground" />}
      bodyClassName="p-4"
    >
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        ) : !skills?.length ? (
          <p className="text-sm text-muted-foreground">
            No skills logged yet — add the ones you&apos;d put on a resume.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <SkillChip key={s.id} skill={s} />
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="e.g. Python, Figma, Public speaking"
          />
          <Button
            type="button"
            className="pressable shrink-0"
            disabled={create.isPending || !name.trim()}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
      </div>
    </Panel>
  )
}

// ── Certifications ───────────────────────────────────────────────────────

function AddCertForm() {
  const create = useCreateCertification()
  const [name, setName] = useState("")
  const [issuer, setIssuer] = useState("")
  const [issueDate, setIssueDate] = useState("")
  const [expiryDate, setExpiryDate] = useState("")
  const [credentialUrl, setCredentialUrl] = useState("")

  async function submit() {
    if (!name.trim()) {
      toast.error("Name the certification")
      return
    }
    try {
      await create.mutateAsync({
        name: name.trim(),
        issuer: issuer.trim() || undefined,
        issueDate: issueDate || undefined,
        expiryDate: expiryDate || undefined,
        credentialUrl: credentialUrl.trim() || undefined,
      })
      setName("")
      setIssuer("")
      setIssueDate("")
      setExpiryDate("")
      setCredentialUrl("")
      toast.success("Certification added")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't add certification"
      )
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Certification name"
        />
        <Input
          value={issuer}
          onChange={(e) => setIssuer(e.target.value)}
          placeholder="Issuer, e.g. Coursera, AWS"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Issue date (optional)
          </label>
          <Input
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Expiry date (optional)
          </label>
          <Input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>
      </div>
      <Input
        value={credentialUrl}
        onChange={(e) => setCredentialUrl(e.target.value)}
        placeholder="Credential URL (optional)"
        type="url"
      />
      <Button
        type="button"
        className="pressable self-start"
        disabled={create.isPending || !name.trim()}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Add certification
      </Button>
    </div>
  )
}

function CertRow({ cert }: { cert: Certification }) {
  const del = useDeleteCertification()
  const confirm = useConfirm()

  async function remove() {
    const ok = await confirm({
      title: "Delete this certification?",
      description: `"${cert.name}" will be removed from your log.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(cert.id)
    } catch {
      toast.error("Couldn't delete certification")
    }
  }

  const issued = formatDate(cert.issueDate)
  const expires = formatDate(cert.expiryDate)

  return (
    <div className="group flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/60">
      <Award className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-foreground">{cert.name}</p>
          <Badge variant="outline" className="h-5 px-1.5 py-0">
            <StatusLamp
              tone={STATUS_TONE[cert.status]}
              label={STATUS_LABEL[cert.status]}
            />
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {cert.issuer ?? "Unlisted issuer"}
          {issued ? ` · Issued ${issued}` : ""}
          {expires ? ` · Expires ${expires}` : ""}
        </p>
        {cert.credentialUrl ? (
          <a
            href={cert.credentialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View credential
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>
      <button
        type="button"
        onClick={remove}
        aria-label="Delete certification"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function CertificationsPanel() {
  const { data: certs, isLoading } = useCertifications()

  return (
    <Panel
      title="Certifications"
      headerRight={<Award className="h-4 w-4 text-muted-foreground" />}
      bodyClassName="p-4"
    >
      <div className="flex flex-col gap-4">
        <AddCertForm />

        <div className="border-t border-border pt-3">
          {isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ) : !certs?.length ? (
            <EmptyState
              icon={Award}
              title="No certifications yet"
              description="Log completed courses, workshops, or credentials here."
            />
          ) : (
            <ul>
              {certs.map((c) => (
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

export default function SkillsPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Skills & certifications"
        subtitle="A running log of what you can do and what you've earned."
      />
      <SkillsPanel />
      <CertificationsPanel />
    </div>
  )
}
