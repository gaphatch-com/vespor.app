/** The company and support contact, in one place so every page agrees. */
export const LEGAL_ENTITY = "Tuenx Technologies Pvt. Ltd."
export const SUPPORT_EMAIL = "hello@vespor.app"

/** The date these policies were published with. A later revision needs its own
 *  literal date: it is a fact about an agreement, not a display value. */
export const LEGAL_EFFECTIVE = "August 10, 2026"

export function LegalLayout({
  title,
  dated = true,
  children,
}: {
  kicker?: string
  title: string
  dated?: boolean
  children: React.ReactNode
}) {
  return (
    <main>
      <h1>{title}</h1>
      {dated && (
        <p>
          Effective {LEGAL_EFFECTIVE}. {LEGAL_ENTITY}
        </p>
      )}
      {children}
    </main>
  )
}

export function LegalSection({
  n,
  title,
  children,
}: {
  n: number
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h2>
        {n}. {title}
      </h2>
      {children}
    </section>
  )
}
