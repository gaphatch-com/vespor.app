/**
 * The shared class for raw <input>/<select>/<textarea> elements — the ones that
 * don't go through components/ui/input.tsx. Nine files had each declared their
 * own byte-identical copy of this string.
 *
 * `text-base md:text-sm` is the load-bearing part, and matches ui/input.tsx:
 * iOS Safari zooms the viewport whenever a focused field's font-size is under
 * 16px, so a plain `text-sm` (14px) made every dialog on an iPhone jump on
 * focus and stay zoomed. 16px on mobile, 14px from `md` up where no such rule
 * applies.
 *
 * Width is deliberately included as `w-full` — the one caller that wants
 * something else composes over it with cn(fieldClass, "w-20").
 */
export const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
