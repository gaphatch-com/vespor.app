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
    fontFamily: "var(--font-sans-body), system-ui, sans-serif",
  },
  elements: {
    rootBox: "w-full",
    // The widget renders inside our own "admit card" frame, so Clerk's own card
    // chrome must be fully neutralized — otherwise you get a card-within-a-card
    // that overflows the frame. Clerk v5's structure is rootBox > cardBox > card;
    // `cardBox` is the element that carries the shadow/border/background, so it
    // MUST be flattened too (styling only `card` leaves cardBox's default chrome
    // visible). CSS objects (not class strings) are used because Clerk re-injects
    // these properties via CSS-in-JS and would override Tailwind classes.
    cardBox: {
      boxShadow: "none",
      border: "none",
      borderRadius: "0",
      backgroundColor: "transparent",
      width: "100%",
      minWidth: "0",
    },
    card: {
      boxShadow: "none",
      border: "none",
      borderRadius: "0",
      backgroundColor: "transparent",
      padding: "0",
      margin: "0",
      width: "100%",
      minWidth: "0",
    },
    header: "hidden",
    logoBox: "hidden",
    // Extra top room so the social button's "last used" badge clears the
    // perforation above it.
    main: "pt-4 pb-1",
    // Flatten the branded footer strip (its tinted background boxes in the frame).
    footer: {
      background: "transparent",
      backgroundImage: "none",
      borderTop: "none",
      boxShadow: "none",
      padding: "1rem 0 0",
    },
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
    // Clerk sticks a "last used" chip on the returning user's provider button; it
    // pokes past our clipped frame edge and reads as broken, so hide it.
    lastAuthenticationStrategyBadge: { display: "none" },
    identityPreviewEditButton: "text-primary",
    formResendCodeLink: "text-primary",
    otpCodeFieldInput: "border-border",
    alert: "rounded-md",
    alertText: "text-sm",
  },
}
