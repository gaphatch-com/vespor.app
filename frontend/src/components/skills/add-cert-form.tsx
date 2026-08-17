"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCreateCertification } from "@/features/skills/hooks/use-certifications"

export function AddCertForm() {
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
