"use client"

import { Suspense, useState, type ReactNode } from "react"
import { ClerkProvider } from "@clerk/nextjs"
import { clerkAppearance } from "@/lib/integrations/clerk-appearance"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { ThemeProvider } from "next-themes"
import { usePathname } from "next/navigation"
import { Toaster } from "@/components/ui/sonner"
import { AnalyticsProvider } from "@/components/layout/analytics-provider"
import { ThemeColorMeta } from "@/components/layout/theme-color-meta"
import { QueryIdentityReset } from "@/components/layout/query-identity-reset"

export function Providers({ children }: { children: ReactNode }) {
  // The public site is light only; the admin panel keeps its theme toggle.
  const pathname = usePathname()
  const forcedTheme = pathname?.startsWith("/admin") ? undefined : "light"
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  const tree = (clerked: boolean) => (
    <QueryClientProvider client={queryClient}>
      {/* Query keys are identity-free so a cold load fires each request once;
          this drops the cache when the signed-in user actually changes. Only
          mountable under ClerkProvider, hence the flag. */}
      {clerked && <QueryIdentityReset />}
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        forcedTheme={forcedTheme}
        enableSystem={false}
        disableTransitionOnChange
      >
        <ThemeColorMeta />
        {children}
        {/* No `richColors`: sonner's own palette ignores the token system, so
            success/error toasts shipped colours nothing else in the app uses.
            ui/sonner.tsx maps every toast slot onto semantic tokens instead. */}
        <Toaster position="top-right" />
        <Suspense fallback={null}>
          <AnalyticsProvider />
        </Suspense>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )

  // Clerk is only mounted once its publishable key is configured, so the app
  // builds and runs before auth keys are wired in (services connected later).
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return tree(false)
  }

  return <ClerkProvider appearance={clerkAppearance}>{tree(true)}</ClerkProvider>
}
