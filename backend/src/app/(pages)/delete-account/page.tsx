import type { Metadata } from "next"
import { LegalLayout, SUPPORT_EMAIL } from "../legal"

export const metadata: Metadata = {
  title: "Delete your account",
  description: "How to delete your Vespor account and data.",
}

// Google Play asks for a public page where deletion can be requested without
// the app installed.
export default function DeleteAccountPage() {
  return (
    <LegalLayout title="Delete your account" dated={false}>
      <h2>In the app</h2>
      <p>
        On iPhone, open Me, then Your data, then Delete account. It takes effect
        straight away.
      </p>
      <h2>Without the app</h2>
      <p>
        Email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20account`}>
          {SUPPORT_EMAIL}
        </a>{" "}
        from the address you signed up with and ask us to delete your account.
      </p>
      <h2>What is deleted</h2>
      <p>
        Your profile, subjects, timetable, attendance, marks, tasks, habits,
        notes, files, flashcards and settings. We may keep limited records where
        the law, security or billing requires it, as the privacy policy
        explains.
      </p>
    </LegalLayout>
  )
}
