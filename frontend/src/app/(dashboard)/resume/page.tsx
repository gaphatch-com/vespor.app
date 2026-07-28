"use client"

import { useState } from "react"
import Link from "next/link"
import { Award, Download, FileText, Plus, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useResumeProfile,
  useSaveResumeProfile,
  useResumeEducation,
  useAddEducation,
  useDeleteEducation,
  useResumeExperience,
  useAddExperience,
  useDeleteExperience,
  useResumeProjects,
  useAddProject,
  useDeleteProject,
  type ResumeEducation,
  type ResumeExperience,
  type ResumeProject,
} from "@/hooks/use-resume"
import { useSkills } from "@/hooks/use-skills"
import { useCertifications } from "@/hooks/use-certifications"

async function downloadResumePdf() {
  const res = await fetch("/api/resume/export/pdf")
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error || "Couldn't generate PDF")
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "resume.pdf"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function fmtMonth(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  })
}

// ── Profile ──────────────────────────────────────────────────────────────

function ProfileForm() {
  const { data: profile, isLoading } = useResumeProfile()
  const save = useSaveResumeProfile()

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [location, setLocation] = useState("")
  const [linkedin, setLinkedin] = useState("")
  const [github, setGithub] = useState("")
  const [website, setWebsite] = useState("")
  const [summary, setSummary] = useState("")
  const [hydrated, setHydrated] = useState(false)

  if (profile && !hydrated) {
    setFullName(profile.fullName ?? "")
    setEmail(profile.email ?? "")
    setPhone(profile.phone ?? "")
    setLocation(profile.location ?? "")
    setLinkedin(profile.linkedin ?? "")
    setGithub(profile.github ?? "")
    setWebsite(profile.website ?? "")
    setSummary(profile.summary ?? "")
    setHydrated(true)
  }

  async function submit() {
    try {
      await save.mutateAsync({
        fullName,
        email,
        phone,
        location,
        linkedin,
        github,
        website,
        summary,
      })
      toast.success("Profile saved")
    } catch {
      toast.error("Couldn't save profile")
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-full rounded-md" />
        <Skeleton className="h-9 w-full rounded-md" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full name"
        />
        <Input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          type="email"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone"
        />
        <Input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location, e.g. Bengaluru, India"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          value={linkedin}
          onChange={(e) => setLinkedin(e.target.value)}
          placeholder="LinkedIn"
        />
        <Input
          value={github}
          onChange={(e) => setGithub(e.target.value)}
          placeholder="GitHub"
        />
        <Input
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="Portfolio site"
        />
      </div>
      <Textarea
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        placeholder="A 2-3 sentence summary — what you're studying, what you're good at, what you're looking for."
        rows={3}
      />
      <Button
        type="button"
        variant="secondary"
        className="pressable self-start"
        disabled={save.isPending}
        onClick={submit}
      >
        Save profile
      </Button>
    </div>
  )
}

// ── Education ────────────────────────────────────────────────────────────

function EducationSection() {
  const { data: rows, isLoading } = useResumeEducation()
  const add = useAddEducation()
  const del = useDeleteEducation()
  const confirm = useConfirm()

  const [institution, setInstitution] = useState("")
  const [degree, setDegree] = useState("")
  const [fieldOfStudy, setFieldOfStudy] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [gpa, setGpa] = useState("")

  async function submit() {
    if (!institution.trim() || !degree.trim()) {
      toast.error("Add an institution and degree")
      return
    }
    try {
      await add.mutateAsync({
        institution: institution.trim(),
        degree: degree.trim(),
        fieldOfStudy: fieldOfStudy.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        gpa: gpa.trim() || undefined,
      })
      setInstitution("")
      setDegree("")
      setFieldOfStudy("")
      setStartDate("")
      setEndDate("")
      setGpa("")
    } catch {
      toast.error("Couldn't add education")
    }
  }

  async function remove(row: ResumeEducation) {
    const ok = await confirm({
      title: "Remove this entry?",
      description: `"${row.institution}" will be removed.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(row.id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Panel title="Education" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">No education added yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {r.institution}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[r.degree, r.fieldOfStudy].filter(Boolean).join(", ")}
                    {r.gpa ? ` · GPA ${r.gpa}` : ""}
                    {r.startDate || r.endDate
                      ? ` · ${fmtMonth(r.startDate)} – ${fmtMonth(r.endDate) || "Present"}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label="Remove"
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Institution"
            />
            <Input
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="Degree, e.g. B.Tech"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Field of study"
            />
            <Input
              value={gpa}
              onChange={(e) => setGpa(e.target.value)}
              placeholder="GPA (optional)"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add education
          </Button>
        </div>
      </div>
    </Panel>
  )
}

// ── Experience ───────────────────────────────────────────────────────────

function ExperienceSection() {
  const { data: rows, isLoading } = useResumeExperience()
  const add = useAddExperience()
  const del = useDeleteExperience()
  const confirm = useConfirm()

  const [company, setCompany] = useState("")
  const [title, setTitle] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [current, setCurrent] = useState(false)
  const [bulletsText, setBulletsText] = useState("")

  async function submit() {
    if (!company.trim() || !title.trim()) {
      toast.error("Add a company and title")
      return
    }
    try {
      await add.mutateAsync({
        company: company.trim(),
        title: title.trim(),
        startDate: startDate || undefined,
        endDate: current ? undefined : endDate || undefined,
        current,
        bullets: bulletsText
          .split("\n")
          .map((b) => b.trim())
          .filter(Boolean),
      })
      setCompany("")
      setTitle("")
      setStartDate("")
      setEndDate("")
      setCurrent(false)
      setBulletsText("")
    } catch {
      toast.error("Couldn't add experience")
    }
  }

  async function remove(row: ResumeExperience) {
    const ok = await confirm({
      title: "Remove this entry?",
      description: `"${row.title} at ${row.company}" will be removed.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(row.id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Panel title="Experience" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">
            No experience added yet — internships count.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {r.title} · {r.company}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtMonth(r.startDate)} –{" "}
                    {r.current ? "Present" : fmtMonth(r.endDate)}
                  </p>
                  {r.bullets.length > 0 ? (
                    <ul className="mt-1 list-disc pl-4">
                      {r.bullets.map((b, i) => (
                        <li key={i} className="text-xs text-muted-foreground">
                          {b}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label="Remove"
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company"
            />
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title, e.g. SWE Intern"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              disabled={current}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={current}
              onChange={(e) => setCurrent(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            I currently work here
          </label>
          <Textarea
            value={bulletsText}
            onChange={(e) => setBulletsText(e.target.value)}
            placeholder={"One bullet per line, e.g.\nBuilt X that improved Y by Z%\nShipped A used by B users"}
            rows={3}
          />
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add experience
          </Button>
        </div>
      </div>
    </Panel>
  )
}

// ── Projects ─────────────────────────────────────────────────────────────

function ProjectsSection() {
  const { data: rows, isLoading } = useResumeProjects()
  const add = useAddProject()
  const del = useDeleteProject()
  const confirm = useConfirm()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [techStack, setTechStack] = useState("")
  const [link, setLink] = useState("")

  async function submit() {
    if (!name.trim()) {
      toast.error("Name the project")
      return
    }
    try {
      await add.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        techStack: techStack
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        link: link.trim() || undefined,
      })
      setName("")
      setDescription("")
      setTechStack("")
      setLink("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add project")
    }
  }

  async function remove(row: ResumeProject) {
    const ok = await confirm({
      title: "Remove this project?",
      description: `"${row.name}" will be removed.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(row.id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Panel title="Projects" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">No projects added yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{r.name}</p>
                  {r.description ? (
                    <p className="text-xs text-muted-foreground">
                      {r.description}
                    </p>
                  ) : null}
                  {r.techStack.length > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {r.techStack.join(", ")}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label="Remove"
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
          />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One or two lines on what it does and your role"
            rows={2}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Tech stack, comma-separated"
            />
            <Input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Link (optional)"
              type="url"
            />
          </div>
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add project
          </Button>
        </div>
      </div>
    </Panel>
  )
}

// ── Skills / certs summary (read-only — managed on /skills) ─────────────

function SkillsSummary() {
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
        <EmptyState
          icon={Sparkles}
          title="Nothing logged yet"
          description="Add skills and certifications and they'll be pulled into your resume automatically."
          action={{
            label: "Go to Skills",
            onClick: () => {
              window.location.href = "/skills"
            },
          }}
        />
      ) : (
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-muted-foreground">
            Pulled in automatically from{" "}
            <Link href="/skills" className="text-primary hover:underline">
              your Skills page
            </Link>
            {" "}— {skills?.length ?? 0} skill{(skills?.length ?? 0) === 1 ? "" : "s"},{" "}
            {certs?.length ?? 0} certification{(certs?.length ?? 0) === 1 ? "" : "s"}.
          </p>
        </div>
      )}
    </Panel>
  )
}

export default function ResumePage() {
  const [downloading, setDownloading] = useState(false)

  async function handleDownload() {
    setDownloading(true)
    try {
      await downloadResumePdf()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't download PDF")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Resume builder"
        subtitle="Fill this in once — export an ATS-friendly PDF whenever you need it."
        action={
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

      <Panel
        title="Profile"
        headerRight={<FileText className="h-4 w-4 text-muted-foreground" />}
        bodyClassName="p-4"
      >
        <ProfileForm />
      </Panel>

      <EducationSection />
      <ExperienceSection />
      <ProjectsSection />
      <SkillsSummary />
    </div>
  )
}
