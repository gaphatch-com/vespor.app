"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { useQueryClient } from "@tanstack/react-query"
import { SignOutButton } from "@clerk/nextjs"
import {
  CreditCard,
  LogOut,
  MessageCircle,
  Monitor,
  Moon,
  Sliders,
  Sun,
  User as UserIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { StatusLamp } from "@/components/control/status-lamp"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ErrorCard } from "@/components/shared/async-states"
import { PlanActions } from "@/components/shared/plan-actions"
import { DigestPrefs } from "@/features/settings/components/digest-prefs"
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import { TelegramLink } from "@/components/shared/telegram-link"
import { WhatsAppLink } from "@/components/shared/whatsapp-link"
import { StatProgress } from "@/components/shared/stat-progress"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useUser } from "@/hooks/use-user"
import { useFiles, formatBytes } from "@/features/files/hooks/use-files"

// SignOutButton needs ClerkProvider, which providers.tsx only mounts once keys
// exist — guard so the page builds/prerenders before Clerk is configured.
const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

const TAB_VALUES = ["profile", "plan", "preferences", "integrations"] as const
type TabValue = (typeof TAB_VALUES)[number]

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
  const router = useRouter()
  const searchParams = useSearchParams()
  // `useUser().degraded` is DELIBERATELY not rendered as an error here
  // (contracts §3.5): the hook reports degraded on a plain 401, and a lapsed
  // session is not a failure — the shell redirects those visitors to sign-in.
  // `user === null` means "not loaded yet", never "something broke".
  const { data: user, isPending: userPending } = useUser()
  const files = useFiles()
  const queryClient = useQueryClient()
  const [savingStream, setSavingStream] = useState(false)

  // Tab state lives in the URL so support can link straight at Integrations,
  // which is where the Telegram/WhatsApp linking flows are.
  const tabParam = searchParams.get("tab")
  const tab: TabValue = (TAB_VALUES as readonly string[]).includes(
    tabParam ?? ""
  )
    ? (tabParam as TabValue)
    : "profile"

  function onTabChange(next: string) {
    // replace, not push — switching tabs must not stack history entries.
    router.replace(next === "profile" ? "/settings" : `/settings?tab=${next}`, {
      scroll: false,
    })
  }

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

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader
        eyebrow="Account"
        title="Your"
        accent="settings"
        subtitle="Manage your profile, plan, and preferences."
        actions={
          <StatusLamp
            tone={isPro ? "live" : "idle"}
            label={isPro ? "Student Pro" : "Free plan"}
            pulse={isPro}
          />
        }
      />

      <Tabs value={tab} onValueChange={onTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">
            <UserIcon className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Profile</span>
          </TabsTrigger>
          <TabsTrigger value="plan">
            <CreditCard className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Plan &amp; storage</span>
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Sliders className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Preferences</span>
          </TabsTrigger>
          <TabsTrigger value="integrations">
            <MessageCircle className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Integrations</span>
          </TabsTrigger>
        </TabsList>

        {/* Profile + account */}
        <TabsContent value="profile" className="flex flex-col gap-5">
          <Panel title="Profile">
            {userPending ? (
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
                    <AvatarImage
                      src={user.avatarUrl}
                      alt={user.name ?? "You"}
                    />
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
                    <p className="label-mono mt-1">
                      {user.studentProfile.branch}
                      {user.studentProfile.year
                        ? ` · Year ${user.studentProfile.year}`
                        : ""}
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Account">
            {hasClerk ? (
              <SignOutButton>
                <Button variant="secondary" className="pressable">
                  <LogOut className="h-4 w-4" /> Sign out
                </Button>
              </SignOutButton>
            ) : (
              <Button variant="secondary" className="pressable" asChild>
                <Link href="/">
                  <LogOut className="h-4 w-4" /> Sign out
                </Link>
              </Button>
            )}
          </Panel>
        </TabsContent>

        {/* Plan + storage */}
        <TabsContent value="plan" className="flex flex-col gap-5">
          <Panel
            title="Plan"
            headerRight={
              <Badge variant={isPro ? "default" : "secondary"}>
                {isPro ? "Student Pro" : "Free"}
              </Badge>
            }
            bodyClassName="flex flex-col gap-3"
            className={
              !isPro && !userPending ? "ring-1 ring-primary/20" : undefined
            }
          >
            <p className="text-sm text-muted-foreground">
              {isPro
                ? "You're on Student Pro — unlimited AI, larger storage, and priority features."
                : user?.paymentsAvailable === false
                  ? "You're on the Free plan. Student Pro — unlimited AI generations and more — is coming soon."
                  : "You're on the Free plan. Upgrade to Student Pro for unlimited AI generations and more."}
            </p>
            <PlanActions
              isPro={isPro}
              paymentsAvailable={user?.paymentsAvailable}
            />
          </Panel>

          <Panel title="Storage" bodyClassName="flex flex-col gap-2">
            {/* No default limit on failure. The old fallback of 1 GB told a
                Pro user their ceiling was the Free cap whenever the hook
                degraded — a confident, wrong statement about what they paid
                for. An unknown quota renders as an error, never as a number. */}
            {files.isPending ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-2 w-full" />
              </div>
            ) : files.isError || files.degraded || !files.data ? (
              <ErrorCard
                onRetry={() => void files.refetch()}
                title="Couldn't load your storage"
                body="Your files are safe — we just couldn't read the quota."
              />
            ) : (
              (() => {
                const used = files.data.used
                const limit = files.data.limit
                const storagePct = limit
                  ? Math.min(100, Math.round((used / limit) * 100))
                  : 0
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="label-mono">USED</span>
                      <span className="readout text-xs text-muted-foreground">
                        {formatBytes(used)} / {formatBytes(limit)}
                      </span>
                    </div>
                    <StatProgress
                      value={storagePct}
                      color={
                        storagePct > 90
                          ? "hsl(var(--destructive))"
                          : "hsl(var(--primary))"
                      }
                    />
                    {!isPro ? (
                      <p className="text-xs text-muted-foreground">
                        Free includes 1 GB. Upgrade to Pro for 10 GB.
                      </p>
                    ) : null}
                  </>
                )
              })()
            )}
          </Panel>
        </TabsContent>

        {/* Preferences: stream + briefing + appearance */}
        <TabsContent value="preferences" className="flex flex-col gap-5">
          <DigestPrefs />

          <Panel title="Stream" bodyClassName="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Tailors AI study tools and the community library to your course.
            </p>
            <StreamPicker
              value={currentStream}
              onSelect={changeStream}
              disabled={savingStream || userPending}
            />
          </Panel>

          <Panel title="Appearance">
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => {
                const Icon = t.icon
                const active = theme === t.value
                return (
                  <Button
                    key={t.value}
                    type="button"
                    variant={active ? "default" : "outline"}
                    onClick={() => setTheme(t.value)}
                    className="pressable flex h-auto flex-col gap-2 py-4"
                  >
                    <Icon className="h-5 w-5" />
                    {t.label}
                  </Button>
                )
              })}
            </div>
          </Panel>
        </TabsContent>

        {/* Integrations */}
        <TabsContent value="integrations" className="flex flex-col gap-5">
          <Panel
            title="Telegram bot"
            headerRight={<Badge variant="secondary">Free</Badge>}
          >
            <TelegramLink />
          </Panel>

          <Panel
            title="WhatsApp bot"
            headerRight={
              <Badge variant={isPro ? "default" : "secondary"}>
                {isPro ? "Student Pro" : "Pro only"}
              </Badge>
            }
          >
            {isPro ? (
              <WhatsAppLink />
            ) : (
              <p className="text-sm text-muted-foreground">
                The WhatsApp bot is part of Student Pro. The Telegram bot above
                is included on every plan.
              </p>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  )
}
