import type { Metadata, Viewport } from "next"
import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { PWARegister } from "@/components/layout/pwa-register"
import { AuroraBackground } from "@/components/layout/aurora-background"

// "Control Room" type system: an engineered grotesque for display, a mono for
// every instrument readout (numerals, labels, eyebrows), Inter for body.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
})

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
  themeColor: "#0B0E14",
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
        className={`${spaceGrotesk.variable} ${inter.variable} ${plexMono.variable} font-sans antialiased`}
      >
        <AuroraBackground />
        <Providers>{children}</Providers>
        <PWARegister />
      </body>
    </html>
  )
}
