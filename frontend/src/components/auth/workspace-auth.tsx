import { SignIn, SignUp } from "@clerk/nextjs"
import Link from "next/link"
import { WingBrandMark } from "@/components/brand/mascot"
import "./workspace-auth.css"

export function WorkspaceAuth({ mode }: { mode: "sign-in" | "sign-up" }) {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
  const appearance = {
    variables: {
      colorPrimary: "rgb(var(--m-mint-deep))",
      colorTextOnPrimaryBackground: "rgb(var(--m-surface))",
      colorBackground: "rgb(var(--m-bg))",
      colorText: "rgb(var(--m-ink))",
      colorTextSecondary: "rgb(var(--m-ink-muted))",
      colorInputBackground: "rgb(var(--m-surface))",
      colorInputText: "rgb(var(--m-ink))",
      colorDanger: "rgb(var(--m-coral))",
      fontFamily: "var(--font-sans-body), sans-serif",
      fontSize: "14px",
      borderRadius: "10px",
    },
    elements: {
      logoBox: { display: "none" },
      headerTitle: {
        fontSize: "26px",
        lineHeight: "1.25",
        letterSpacing: "-0.5px",
      },
      headerSubtitle: { fontSize: "14px", lineHeight: "1.5" },
      formButtonPrimary: { minHeight: "44px" },
      formFieldInput: { minHeight: "44px" },
      socialButtonsBlockButton: { minHeight: "44px" },
    },
  }

  return (
    <main className="mint dw-auth">
      <aside className="dw-auth-brand-panel">
        <Link href="/" className="dw-auth-brand" aria-label="Vespor home">
          <WingBrandMark />
        </Link>
        <div className="dw-auth-intro">
          <p>
            Your daily
            <br />
            <em>workspace.</em>
          </p>
          <div className="dw-auth-art" aria-hidden="true">
            <svg viewBox="0 0 480 330" fill="none">
              <circle className="dw-art-halo" cx="244" cy="165" r="141" />
              <circle className="dw-art-halo" cx="244" cy="165" r="112" />
              <path
                className="dw-art-trail"
                d="M25 271C116 301 103 127 223 151S362 302 455 98"
              />
              <circle className="dw-art-sun" cx="374" cy="65" r="27" />
              <path
                className="dw-art-wing"
                transform="translate(108 69) scale(5.4)"
                d="M2 24C13 8 30 12 47 1 39 16 24 14 2 24ZM0 31c10-10 24-8 36-15C29 29 15 25 0 31Z"
              />
              <path
                className="dw-art-star"
                d="M82 62v24M70 74h24M405 248v16M397 256h16"
              />
              <circle className="dw-art-sky" cx="69" cy="243" r="7" />
              <circle className="dw-art-sky" cx="431" cy="157" r="3" />
            </svg>
          </div>
        </div>
      </aside>
      <section
        className="dw-auth-form"
        aria-label={mode === "sign-up" ? "Sign up" : "Sign in"}
      >
        {configured ? (
          mode === "sign-up" ? (
            <SignUp
              routing="path"
              path="/sign-up"
              signInUrl="/sign-in"
              signInForceRedirectUrl="/workspace"
              forceRedirectUrl="/workspace"
              appearance={appearance}
            />
          ) : (
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              signUpForceRedirectUrl="/workspace"
              forceRedirectUrl="/workspace"
              appearance={appearance}
            />
          )
        ) : (
          <div className="dw-auth-unavailable">
            <h1>Sign-in unavailable</h1>
            <p>Account sign-in is not configured for this local server.</p>
            <Link href="/workspace">Open the local preview</Link>
          </div>
        )}
        <nav className="dw-auth-legal" aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </section>
    </main>
  )
}
