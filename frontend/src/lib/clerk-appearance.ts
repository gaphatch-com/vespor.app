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
    // The `card` uses a CSS object rather than class strings for properties
    // (box-shadow, width) that Clerk's CSS-in-JS re-injects and would otherwise
    // override our Tailwind classes. CSS objects are applied by Clerk with
    // higher specificity and reliably beat the defaults.
    card: {
      boxShadow: "none",
      width: "100%",
      minWidth: "0",
      padding: "0",
      backgroundColor: "transparent",
      border: "none",
    },
    header: "hidden",
    main: "py-2",
    footer: "pt-4 pb-0 px-0",
    footerAction: "text-center",
    footerActionText: "text-muted-foreground text-sm",
    footerActionLink: "text-primary hover:text-primary/80 font-medium text-sm",
    formButtonPrimary:
      "bg-primary hover:bg-primary/90 text-primary-foreground shadow-none normal-case text-sm font-sans font-medium mt-2",
    formFieldInput:
      "border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary",
    formFieldLabel: "text-foreground font-medium",
    formFieldRow: "mb-1",
    dividerLine: "bg-border",
    dividerText: "text-muted-foreground",
    dividerRow: "my-3",
    socialButtonsBlockButton: "border-border hover:bg-accent",
    socialButtonsBlockButtonText: "font-medium text-foreground",
    socialButtonsBlockButtonArrow: "text-muted-foreground",
    identityPreviewEditButton: "text-primary",
    formResendCodeLink: "text-primary",
    otpCodeFieldInput: "border-border",
    alert: "rounded-md",
    alertText: "text-sm",
  },
}
