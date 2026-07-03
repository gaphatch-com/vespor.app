"use client"

import { useState } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { useQueryClient } from "@tanstack/react-query"
import { SignOutButton } from "@clerk/nextjs"
import { LogOut, Monitor, Moon, Sun } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PlanActions } from "@/components/shared/plan-actions"
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import { WhatsAppLink } from "@/components/shared/whatsapp-link"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useUser } from "@/hooks/use-user"
import { useFiles, formatBytes } from "@/hooks/use-files"

// SignOutButton needs ClerkProvider, which providers.tsx only mounts once keys
// exist — guard so the page builds/prerenders before Clerk is configured.
const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

function initials(name?: string | null, email?: string) {
  const base = name || email || "U"
  return base
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { data: user, isLoading } = useUser()
  const { data: filesData } = useFiles()
  const queryClient = useQueryClient()
  const [savingStream, setSavingStream] = useState(false)

  const currentStream = user?.studentProfile?.stream ?? null

  async function changeStream(next: StreamValue) {
    if (savingStream || next === currentStream) return
    setSavingStream(true)
    try {
      const res = await fetch("/api/user/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stream: next }),
      })
      if (!res.ok) throw new Error()
      await queryClient.invalidateQueries({ queryKey: ["user", "me"] })
      toast.success("Stream updated")
    } catch {
      toast.error("Couldn't update stream. Please try again.")
    } finally {
      setSavingStream(false)
    }
  }

  const isPro = String(user?.plan).toUpperCase() === "PRO"
  const used = filesData?.used ?? 0
  const limit = filesData?.limit ?? 1_073_741_824
  const storagePct = Math.min(100, Math.round((used / limit) * 100))

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, plan, and preferences.
        </p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14">
                {user?.avatarUrl ? (
                  <AvatarImage src={user.avatarUrl} alt={user.name ?? "You"} />
                ) : null}
                <AvatarFallback>
                  {initials(user?.name, user?.email)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {user?.name ?? "Your account"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user?.email ?? "—"}
                </p>
                {user?.studentProfile?.branch ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {user.studentProfile.branch}
                    {user.studentProfile.year
                      ? ` · Year ${user.studentProfile.year}`
                      : ""}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stream */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stream</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Tailors AI study tools and the community library to your course.
          </p>
          <StreamPicker
            value={currentStream}
            onSelect={changeStream}
            disabled={savingStream || isLoading}
          />
        </CardContent>
      </Card>

      {/* Plan */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Plan</CardTitle>
          <Badge variant={isPro ? "default" : "secondary"}>
            {isPro ? "Student Pro" : "Free"}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {isPro
              ? "You're on Student Pro — unlimited AI, larger storage, and priority features."
              : "You're on the Free plan. Upgrade to Student Pro for unlimited AI generations and more."}
          </p>
          <PlanActions isPro={isPro} />
        </CardContent>
      </Card>

      {/* Storage */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Storage</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Used</span>
            <span>
              {formatBytes(used)} / {formatBytes(limit)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full ${storagePct > 90 ? "bg-destructive" : "bg-primary"}`}
              style={{ width: `${storagePct}%` }}
            />
          </div>
          {!isPro ? (
            <p className="text-xs text-muted-foreground">
              Free includes 1 GB. Upgrade to Pro for 10 GB.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* WhatsApp */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">WhatsApp bot</CardTitle>
        </CardHeader>
        <CardContent>
          <WhatsAppLink />
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => {
              const Icon = t.icon
              const active = theme === t.value
              return (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm transition ${
                    active
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent>
          {hasClerk ? (
            <SignOutButton>
              <Button variant="secondary">
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </SignOutButton>
          ) : (
            <Button variant="secondary" asChild>
              <Link href="/">
                <LogOut className="h-4 w-4" /> Sign out
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
