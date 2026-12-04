"use client"
import { useRef, useState, type FormEvent } from "react"
import { useClerk } from "@clerk/nextjs"
import { DRAFT_KEY } from "@/features/onboarding/draft"
import { Modal } from "./components"
import { CONFIRM_WORD, deleteAccount, deleteFailure } from "./delete-account"
import { api } from "./use-workspace"

export function DeleteAccountRow() {
  const { signOut } = useClerk()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")
  const sending = useRef(false)

  function close() {
    if (sending.current) return
    setOpen(false)
    setTyped("")
    setFailure("")
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (sending.current || typed.trim() !== CONFIRM_WORD) return
    sending.current = true
    setBusy(true)
    setFailure("")
    try {
      await deleteAccount(api)
    } catch (error) {
      setFailure(deleteFailure(error))
      sending.current = false
      setBusy(false)
      return
    }
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(DRAFT_KEY))
        .forEach((key) => localStorage.removeItem(key))
      await signOut({ redirectUrl: "/" })
    } catch {
      // The identity is already gone, so signing out can fail.
      window.location.assign("/")
    }
  }

  return (
    <div className="dw-settings-row">
      <div>
        <h3>Delete account</h3>
        <p>
          Permanently deletes your account and everything in it. This cannot be
          undone.
        </p>
        <button className="dw-button danger" onClick={() => setOpen(true)}>
          Delete account
        </button>
      </div>
      {open && (
        <Modal title="Delete your account?" onClose={close}>
          <form className="dw-form" onSubmit={submit}>
            <p>
              Your subjects, notes, tasks, timetable and attendance will be
              permanently deleted. This cannot be undone.
            </p>
            <label>
              Type {CONFIRM_WORD} to confirm
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                autoFocus
              />
            </label>
            {failure && (
              <p className="dw-form-error" role="alert">
                {failure}
              </p>
            )}
            <button
              type="submit"
              className="dw-button danger"
              disabled={busy || typed.trim() !== CONFIRM_WORD}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}
