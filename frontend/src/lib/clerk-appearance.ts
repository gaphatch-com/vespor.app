import type { Appearance } from "@clerk/types"

// Themes Clerk's hosted auth UI to match Vespor's paper/ink design system.
// Colors are CSS custom properties, so this tracks light/dark automatically
// without a separate dark appearance object.
export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "hsl(var(--primary))",
    colorBackground: "hsl(var(--background))",
    colorText: "hsl(var(--foreground))",
    colorTextSecondary: "hsl(var(--muted-foreground))",
    colorInputBackground: "hsl(var(--background))",
    colorInputText: "hsl(var(--foreground))",
    colorDanger: "hsl(var(--destructive))",
    colorSuccess: "hsl(var(--tertiary))",
    colorShimmer: "hsl(var(--border))",
    borderRadius: "0.5rem",
    fontFamily: "var(--font-inter), system-ui, sans-serif",
  },
  elements: {
    rootBox: "w-full",
    card: "shadow-none border-0 bg-transparent p-0 w-full",
    header: "hidden",
    footer: "px-0 pb-0",
    footerAction: "text-center",
    footerActionText: "text-muted-foreground",
    footerActionLink: "text-primary hover:text-primary/80 font-medium",
    formButtonPrimary:
      "bg-primary hover:bg-primary/90 text-primary-foreground shadow-none normal-case text-sm font-sans font-medium",
    formFieldInput:
      "border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary",
    formFieldLabel: "text-foreground font-medium",
    dividerLine: "bg-border",
    dividerText: "text-muted-foreground",
    socialButtonsBlockButton: "border-border hover:bg-accent",
    socialButtonsBlockButtonText: "font-medium text-foreground",
    identityPreviewEditButton: "text-primary",
    formResendCodeLink: "text-primary",
    otpCodeFieldInput: "border-border",
  },
}
