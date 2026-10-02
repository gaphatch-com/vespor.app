"use client"

import { useEffect } from "react"

/**
 * Stops CSS loops (drifting glows, ribbons, sparkles, mascots) in sections the
 * visitor can't see. They otherwise keep painting while off screen, costing
 * frames on the part that is visible and battery on phones.
 */
export function PauseOffscreen() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          e.target.toggleAttribute("data-offscreen", !e.isIntersecting)
        }
      },
      // A little margin so loops are already running when a section arrives.
      { rootMargin: "200px 0px" }
    )
    const watch = () =>
      document
        .querySelectorAll("main > section, main > div > section, footer")
        .forEach((el) => io.observe(el))
    watch()
    // Sections mount client-side on some pages; catch those too.
    const mo = new MutationObserver(watch)
    const main = document.querySelector("main")
    if (main) mo.observe(main, { childList: true, subtree: false })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
  return null
}
