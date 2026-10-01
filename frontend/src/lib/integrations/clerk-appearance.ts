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

/**
 * Clerk's sign-up and sign-in modals on the public site. It renders in a portal outside
 * the `.mint` scope, so colours are the Mint token values (design/tokens.json,
 * light) written out, and it restores the card chrome the global appearance
 * above flattens for the sign-in frame.
 */
export const mintModalAppearance: Appearance = {
  // Production runs Clerk's development instance for now; its orange
  // "Development mode" badge must not show to visitors.
  layout: { unsafe_disableDevelopmentModeWarnings: true },
  variables: {
    colorPrimary: "#2FBF87",
    colorTextOnPrimaryBackground: "#12261E",
    colorBackground: "#FFFFFF",
    colorText: "#12261E",
    colorTextSecondary: "#4F6B5E",
    colorInputBackground: "#F3FBF6",
    colorInputText: "#12261E",
    colorDanger: "#B4341F",
    borderRadius: "1rem",
    fontFamily: "var(--font-nunito), ui-rounded, system-ui, sans-serif",
    fontSize: "1rem",
  },
  elements: {
    // Centre the card in the viewport (Clerk pins modals near the top).
    // "safe center": centred when the card fits, scrolls from the top when a
    // tall card (sign-up on a phone) doesn't, instead of clipping its top.
    modalBackdrop: {
      backgroundColor: "rgba(18, 38, 30, 0.45)",
      backdropFilter: "blur(6px)",
      alignItems: "safe center",
      justifyContent: "center",
      padding: "1rem",
      overflowY: "auto",
    },
    modalContent: { margin: "auto 0" },
    cardBox: {
      backgroundColor: "#FFFFFF",
      border: "1px solid #DCEFE4",
      borderRadius: "28px",
      boxShadow: "0 40px 80px -30px rgba(18, 38, 30, 0.55)",
      width: "100%",
      maxWidth: "440px",
      overflow: "hidden",
    },
    card: {
      backgroundColor: "#FFFFFF",
      boxShadow: "none",
      border: "none",
      borderRadius: "0",
      padding: "2rem 2rem 1.5rem",
      margin: "0",
      "@media (max-width: 480px)": { padding: "1.5rem 1.25rem 1.25rem" },
    },
    header: { display: "flex" },
    headerTitle: { fontSize: "1.6rem", fontWeight: 900, color: "#12261E" },
    headerSubtitle: { color: "#4F6B5E", fontSize: "1rem" },
    formFieldLabel: { color: "#12261E", fontWeight: 700 },
    formFieldInput: {
      backgroundColor: "#F3FBF6",
      border: "2px solid #DCEFE4",
      borderRadius: "999px",
      padding: "0.85rem 1.1rem",
      fontSize: "1rem",
      boxShadow: "none",
    },
    formButtonPrimary: {
      background: "linear-gradient(180deg, #45D39B, #2FBF87)",
      color: "#12261E",
      borderRadius: "999px",
      padding: "0.85rem 1rem",
      fontSize: "1rem",
      fontWeight: 800,
      textTransform: "none",
      boxShadow: "0 10px 24px -12px #2FBF87",
    },
    footer: {
      background: "#F3FBF6",
      backgroundImage: "none",
      borderTop: "1px solid #DCEFE4",
      padding: "0.9rem 0",
    },
    socialButtonsBlockButton: {
      border: "2px solid #DCEFE4",
      borderRadius: "999px",
      padding: "0.75rem 1rem",
      backgroundColor: "#FFFFFF",
    },
    socialButtonsBlockButtonText: { fontWeight: 800, color: "#12261E", fontSize: "1rem" },
    dividerLine: { backgroundColor: "#DCEFE4" },
    dividerText: { color: "#4F6B5E" },
    footerActionText: { color: "#4F6B5E" },
    footerActionLink: { color: "#0E7A54", fontWeight: 700 },
    modalCloseButton: { color: "#4F6B5E" },
  },
}
