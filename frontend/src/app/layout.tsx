import type { Metadata, Viewport } from "next"
import {
  Bricolage_Grotesque,
  Hanken_Grotesk,
  Instrument_Serif,
  JetBrains_Mono,
  Nunito,
} from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { SITE_MODE } from "@/features/marketing/marketing"

// "Vespor v2" type system: Bricolage Grotesque carries display (bold, rounded
// grotesque), Hanken Grotesk carries body, Instrument Serif is the italic accent
// used for one emphasis word per heading, and JetBrains Mono carries labels,
// eyebrows, countdowns, and tabular/code data.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
})

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-body",
  display: "swap",
})

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
})

// Mint: the public site's typeface (rounded, friendly). The fonts above stay
// for the admin panel and sign-in.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL("https://vespor.app"),
  title: {
    default:
      SITE_MODE === "full"
        ? "Vespor — your whole semester, on one calm screen"
        : "Vespor — something calmer is coming",
    template: "%s · Vespor",
  },
  description:
    SITE_MODE === "full"
      ? "Attendance you can trust, a timetable that reminds you, marks and CGPA in one place, and an AI study buddy. The student app for college life, coming to iPhone and Android."
      : "Vespor is a new app for students, in development for iPhone and Android. Join the waitlist to be first in.",
  applicationName: "Vespor",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icon.svg",
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  // Mint page background; ThemeColorMeta re-syncs it when the theme toggles.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3FBF6" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1A15" },
  ],
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${bricolage.variable} ${hanken.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${nunito.variable} font-sans antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
