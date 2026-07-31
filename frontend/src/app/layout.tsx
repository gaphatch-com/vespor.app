import type { Metadata, Viewport } from "next"
import {
  Bricolage_Grotesque,
  Hanken_Grotesk,
  Instrument_Serif,
  JetBrains_Mono,
} from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { PWARegister } from "@/components/layout/pwa-register"
import { AuroraBackground } from "@/components/layout/aurora-background"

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

export const metadata: Metadata = {
  title: "Vespor — Your Academic Second Brain",
  description:
    "Notes, attendance tracking, AI study tools, and Telegram + WhatsApp bots — all in one platform. Built for Indian college students.",
  applicationName: "Vespor",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Vespor",
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  // Light by default (the app defaults to light); ThemeColorMeta re-syncs this
  // to the dark surface when the user toggles dark mode, so the iOS status-bar
  // area always matches the header instead of staying black.
  themeColor: "#121009",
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
        <AuroraBackground />
        <Providers>{children}</Providers>
        <PWARegister />
      </body>
    </html>
  )
}
