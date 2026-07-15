import type { Metadata, Viewport } from "next"
import { Instrument_Sans, Inter, IBM_Plex_Mono } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { PWARegister } from "@/components/layout/pwa-register"
import { AuroraBackground } from "@/components/layout/aurora-background"

// One quiet, professional type system: Instrument Sans carries headings with
// tight tracking; Inter carries UI and body; a mono exists only for real code.
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
})

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Vespor — Your Academic Second Brain",
  description:
    "Notes, attendance tracking, AI study tools, and a Telegram bot — all in one platform. Built for Indian college students.",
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
  themeColor: "#F7F9FB",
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
        className={`${instrumentSans.variable} ${inter.variable} ${plexMono.variable} font-sans antialiased`}
      >
        <AuroraBackground />
        <Providers>{children}</Providers>
        <PWARegister />
      </body>
    </html>
  )
}
