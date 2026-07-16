import { MarketingPage } from "@/components/landing/marketing-page"

// Always shows the marketing page — no auth redirect — so /landing works as
// a stable preview URL even while signed in.
export default function LandingPage() {
  return <MarketingPage />
}
