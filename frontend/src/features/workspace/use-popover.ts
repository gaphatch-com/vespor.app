import { useLayoutEffect, useRef } from "react"

/** A modal <dialog> placed beside `anchor`; phones keep it centred. */
export function usePopover(anchor: DOMRect, ...resizesOn: unknown[]) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    return () => dialog?.close()
  }, [])
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    if (window.innerWidth < 801) return
    const gap = 8
    const { offsetWidth: width, offsetHeight: height } = dialog
    const right = anchor.right + gap
    const left =
      right + width <= window.innerWidth - gap
        ? right
        : anchor.left - width - gap
    const clamp = (v: number, size: number, max: number) =>
      Math.max(gap, Math.min(v, max - size - gap))
    Object.assign(dialog.style, {
      position: "fixed",
      margin: "0",
      left: `${clamp(left, width, window.innerWidth)}px`,
      top: `${clamp(anchor.top, height, window.innerHeight)}px`,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, ...resizesOn])
  return ref
}
