"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCreatePost } from "@/features/forum/hooks/use-forum"
import { fieldClass } from "@/lib/field"

/**
 * Submit to the board. Posts as a SHOWCASE into the same table the Q&A uses,
 * so a project gets the same comment thread and the same moderation path.
 */
export function ShareProjectForm() {
  const create = useCreatePost()
  const [title, setTitle] = useState("")
  const [tagline, setTagline] = useState("")
  const [url, setUrl] = useState("")
  const [body, setBody] = useState("")
  const [topics, setTopics] = useState("")

  const canSubmit = title.trim().length > 0 && body.trim().length > 0

  async function submit() {
    if (!canSubmit) return
    const trimmedUrl = url.trim()
    // Match the server's rule so the failure is caught here rather than as a
    // generic 400 after the round trip.
    if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
      toast.error("Link must start with http:// or https://")
      return
    }
    try {
      await create.mutateAsync({
        kind: "SHOWCASE",
        title: title.trim(),
        tagline: tagline.trim() || undefined,
        url: trimmedUrl || undefined,
        body: body.trim(),
        topics: topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 4),
      })
      setTitle("")
      setTagline("")
      setUrl("")
      setBody("")
      setTopics("")
      toast.success("Posted to the board")
    } catch {
      toast.error("Couldn't post that. Try again.")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="showcase-title" className="label-mono">
          What is it
        </label>
        <Input
          id="showcase-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Attendance tracker for our department"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="showcase-tagline" className="label-mono">
          One line (optional)
        </label>
        <Input
          id="showcase-tagline"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          maxLength={140}
          placeholder="Tells you if you can skip tomorrow"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="showcase-url" className="label-mono">
          Link (optional)
        </label>
        <Input
          id="showcase-url"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          maxLength={500}
          placeholder="https://…"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="showcase-body" className="label-mono">
          Tell people about it
        </label>
        <textarea
          id="showcase-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          maxLength={5000}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="showcase-topics" className="label-mono">
          Topics (optional, comma separated)
        </label>
        <Input
          id="showcase-topics"
          value={topics}
          onChange={(e) => setTopics(e.target.value)}
          placeholder="study tools, attendance"
        />
      </div>

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={submit}
          disabled={!canSubmit}
          loading={create.isPending}
        >
          {create.isPending ? "Posting…" : "Post to the board"}
        </Button>
      </div>
    </div>
  )
}
