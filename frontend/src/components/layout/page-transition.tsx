"use client"

import { type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { motion, useReducedMotion, pageEnter } from "@/lib/motion/motion"

// Enter-only page transition: the new route renders immediately and fades up.
// No exit animation — an exit wait (AnimatePresence mode="wait") adds ~200ms of
// dead time to every click, which reads as a slow app.
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()

  if (reduceMotion) return <>{children}</>

  return (
    <motion.div
      key={pathname}
      variants={pageEnter}
      initial="initial"
      animate="animate"
    >
      {children}
    </motion.div>
  )
}
