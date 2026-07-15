import { redirect } from "next/navigation"

// This route was a duplicate copy of the root marketing page and fell out of
// date with each redesign. It now just points home.
export default function LandingPage() {
  redirect("/")
}
