"use client"

import * as React from "react"
import { create } from "zustand"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ConfirmOptions {
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
}

interface ConfirmState {
  open: boolean
  options: ConfirmOptions | null
  resolve: ((value: boolean) => void) | null
  request: (options: ConfirmOptions) => Promise<boolean>
  settle: (value: boolean) => void
}

// A small standalone store (not the shared app-store — this is an ephemeral,
// imperative UI utility, the same shape as sonner's global toast() function +
// its <Toaster /> host, not app state worth centralizing).
const useConfirmStore = create<ConfirmState>((set, get) => ({
  open: false,
  options: null,
  resolve: null,
  request: (options) =>
    new Promise<boolean>((resolve) => {
      // A second confirm() call while one is pending resolves the first as
      // cancelled, so no promise is left dangling.
      get().resolve?.(false)
      set({ open: true, options, resolve })
    }),
  settle: (value) => {
    get().resolve?.(value)
    set({ open: false, resolve: null })
  },
}))

/**
 * Imperative replacement for `window.confirm()`. Resolves `true` if the user
 * confirms, `false` if they cancel, dismiss, or hit Escape — identical guard
 * semantics to `window.confirm()`, just async:
 *
 *   const confirm = useConfirm()
 *   if (!(await confirm({ title, description, destructive: true }))) return
 *   // proceed with the destructive action
 *
 * Requires a `<ConfirmDialogHost />` to be mounted somewhere in the tree
 * (once per layout — see `(dashboard)/layout.tsx` and the admin layout).
 */
export function useConfirm() {
  const request = useConfirmStore((s) => s.request)
  return React.useCallback(
    (options: ConfirmOptions) => request(options),
    [request]
  )
}

/** Renders whichever confirm dialog is currently pending, app-wide. */
export function ConfirmDialogHost() {
  const open = useConfirmStore((s) => s.open)
  const options = useConfirmStore((s) => s.options)
  const settle = useConfirmStore((s) => s.settle)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) settle(false)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{options?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {options?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => settle(false)}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => settle(true)}
            className={
              options?.destructive
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : undefined
            }
          >
            {options?.confirmLabel ?? "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
