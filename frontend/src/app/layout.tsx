import type { Metadata, Viewport } from "next"
import { Manrope, Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/layout/providers"
import { PWARegister } from "@/components/layout/pwa-register"

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Scholr — Your Academic Second Brain",
  description:
    "Notes, attendance tracking, AI study tools, and a WhatsApp bot — all in one platform. Built for Indian college students.",
  applicationName: "Scholr",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Scholr",
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: "#3525cd",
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
        className={`${manrope.variable} ${inter.variable} font-sans antialiased`}
      >
        <Providers>{children}</Providers>
        <PWARegister />
      </body>
    </html>
  )
}
