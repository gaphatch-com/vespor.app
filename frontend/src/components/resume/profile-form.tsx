"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useResumeProfile, useSaveResumeProfile } from "@/features/resume/hooks/use-resume"

export function ProfileForm() {
  const {
    data: profile,
    isPending,
    isError,
    degraded,
    refetch,
  } = useResumeProfile()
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

  // Render-phase sync of server data into local form state. Deliberate, and
  // supported: an effect here would flash empty inputs on first paint.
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

  if (isPending) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-full rounded-md" />
        <Skeleton className="h-9 w-full rounded-md" />
      </div>
    )
  }

  // Editing a blank form and saving it would overwrite a profile that merely
  // failed to load, so a failed read must not fall through to the inputs.
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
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
