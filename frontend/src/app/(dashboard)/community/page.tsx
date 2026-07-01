"use client"

import { Users, BookMarked, Upload, Search } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const UPCOMING = [
  {
    icon: BookMarked,
    title: "Shared library",
    body: "Browse notes, cheat-sheets, and papers shared by students at your university.",
  },
  {
    icon: Upload,
    title: "Contribute",
    body: "Share your best notes and files — build a reputation and help your batch.",
  },
  {
    icon: Search,
    title: "Search by subject",
    body: "Find exactly what you need, filtered by subject, semester, and university.",
  },
]

export default function CommunityPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Community
        </h1>
        <Badge variant="secondary">Coming soon</Badge>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-7 w-7 text-primary" />
          </span>
          <h2 className="font-display text-lg font-bold text-foreground">
            A shared library, built by students
          </h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Soon you&apos;ll be able to discover and share notes and files with
            students across your university — the collective second brain for
            your campus.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {UPCOMING.map((f) => {
          const Icon = f.icon
          return (
            <Card key={f.title}>
              <CardContent className="flex flex-col gap-2 py-6">
                <Icon className="h-5 w-5 text-primary" />
                <p className="font-medium text-foreground">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.body}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
