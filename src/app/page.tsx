import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

// Temporary Sprint 1 Day 1 landing — confirms the design system renders.
// Replaced by auth-aware redirect logic on Day 3 and the marketing page on Day 29.
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-extrabold text-primary-foreground shadow-lg">
          S
        </div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Scholr
        </h1>
        <p className="max-w-md font-sans text-muted-foreground">
          Your academic second brain. Notes, attendance, AI study tools, and a
          WhatsApp bot — all in one place.
        </p>
      </div>

      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col gap-4 p-6">
          <p className="text-sm text-muted-foreground">
            Sprint 1 · Day 1 scaffold is live. Design system check:
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              Primary
            </span>
            <span className="rounded-md bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              Secondary
            </span>
            <span className="rounded-md bg-tertiary px-3 py-1 text-xs font-medium text-tertiary-foreground">
              Tertiary
            </span>
          </div>
          <div className="flex gap-3">
            <Button>Primary button</Button>
            <Button variant="secondary">Secondary</Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
