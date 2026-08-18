import { HomePage } from "@/features/marketing/components/home-page"

// Always shows the home page — no auth redirect — so /landing works as a
// stable preview URL even while signed in.
export default function LandingPage() {
  return <HomePage />
}
