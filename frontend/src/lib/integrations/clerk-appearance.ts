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

/** Public authentication is rendered in a portal outside the marketing theme. */
export const publicAuthModalAppearance: Appearance = {
  layout: {
    unsafe_disableDevelopmentModeWarnings: true,
    logoImageUrl: "/icons/vespor-wing.svg",
    logoLinkUrl: "/",
  },
  variables: {
    colorPrimary: "#141414",
    colorTextOnPrimaryBackground: "#FFFFFF",
    colorBackground: "#FFFFFF",
    colorText: "#141414",
    colorTextSecondary: "#5E5E5E",
    colorInputBackground: "#FFFFFF",
    colorInputText: "#141414",
    colorDanger: "#B4341F",
    borderRadius: "0.875rem",
    fontFamily: "var(--font-sans-body), system-ui, sans-serif",
    fontSize: "0.9375rem",
  },
  elements: {
    modalBackdrop: {
      backgroundColor: "rgba(20, 20, 20, 0.36)",
      backdropFilter: "blur(6px)",
      alignItems: "safe center",
      justifyContent: "center",
      padding: "1rem",
      overflowY: "auto",
    },
    modalContent: { margin: "auto 0" },
    cardBox: {
      backgroundColor: "#FFFFFF",
      border: "1px solid #E3E3E3",
      borderRadius: "24px",
      boxShadow: "0 24px 64px -24px rgba(20, 20, 20, 0.42)",
      width: "100%",
      maxWidth: "440px",
      overflow: "hidden",
    },
    card: {
      backgroundColor: "#FFFFFF",
      boxShadow: "none",
      border: "none",
      borderRadius: "0",
      padding: "1.5rem",
      margin: "0",
      "@media (max-width: 480px)": { padding: "1.25rem 1rem" },
    },
    logoImage: { width: "42px", height: "28px", objectFit: "contain" },
    header: { display: "flex" },
    headerTitle: {
      fontSize: "1.5rem",
      fontWeight: 700,
      letterSpacing: "-0.035em",
    },
    headerSubtitle: { color: "#5E5E5E", fontSize: "0.875rem" },
    formFieldLabel: { fontWeight: 600 },
    formFieldInput: {
      backgroundColor: "#F8F8F8",
      border: "1px solid #E3E3E3",
      borderRadius: "999px",
      minHeight: "44px",
      paddingInline: "0.875rem",
      fontSize: "1rem",
      boxShadow: "none",
    },
    formButtonPrimary: {
      background: "#141414",
      color: "#FFFFFF",
      borderRadius: "999px",
      minHeight: "44px",
      fontWeight: 650,
      textTransform: "none",
      boxShadow: "none",
      "&:hover": { background: "#303030" },
    },
    footer: {
      background: "#F8F8F8",
      backgroundImage: "none",
      borderTop: "1px solid #E3E3E3",
    },
    socialButtonsBlockButton: {
      border: "1px solid #E3E3E3",
      borderRadius: "999px",
      minHeight: "44px",
      backgroundColor: "#FFFFFF",
      "&:hover": { backgroundColor: "#F8F8F8" },
    },
    socialButtonsBlockButtonText: { fontWeight: 650, color: "#141414" },
    dividerLine: { backgroundColor: "#E3E3E3" },
    dividerText: { color: "#5E5E5E" },
    footerActionText: { color: "#5E5E5E" },
    footerActionLink: { color: "#141414", fontWeight: 650 },
    modalCloseButton: { color: "#5E5E5E" },
  },
}
