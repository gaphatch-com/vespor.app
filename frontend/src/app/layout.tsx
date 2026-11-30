import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { SITE_MODE } from "@/features/marketing/marketing"

// "Vespor v2" type system: Bricolage Grotesque carries display (bold, rounded
// grotesque), Hanken Grotesk carries body, Instrument Serif is the italic accent
// used for one emphasis word per heading, and JetBrains Mono carries labels,
// eyebrows, countdowns, and tabular/code data.
const bricolage = localFont({
  src: "./fonts/bricolage.woff2",
  weight: "400 800",
  variable: "--font-display",
  display: "swap",
})

const hanken = localFont({
  src: "./fonts/hanken.woff2",
  weight: "400 900",
  variable: "--font-sans-body",
  display: "swap",
})

const instrumentSerif = localFont({
  src: [
    { path: "./fonts/instrument.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
})

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains.woff2",
  weight: "400 500",
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: false,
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
  icons: { icon: "/icon.svg?v=wing-2", shortcut: "/icon.svg?v=wing-2" },
  // Icons come from the file conventions in this folder: favicon.ico (16,
  // 32, 48), icon.svg (the wing mark, sharp at any size) and apple-icon.png (180).
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  // Mint page background; ThemeColorMeta re-syncs it when the theme toggles.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F6F2" },
    { media: "(prefers-color-scheme: dark)", color: "#F7F6F2" },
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
        className={`${bricolage.variable} ${hanken.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
