import { Card, CardContent } from "@/components/ui/card"

// Placeholder shown on auth pages until Clerk keys are configured (BUILD_PLAN §5.2).
// Keeps the app building and the routes navigable before auth is wired in.
export function AuthNotConfigured() {
  return (
    <Card className="w-full max-w-md">
      <CardContent className="flex flex-col gap-2 p-6 text-center">
        <h1 className="font-display text-lg font-bold text-foreground">
          Authentication not configured
        </h1>
        <p className="text-sm text-muted-foreground">
          Add your Clerk keys to <code>.env.local</code> to enable sign-in. See{" "}
          <code>docs/BUILD_PLAN.md §5.2</code>.
        </p>
      </CardContent>
    </Card>
  )
}
