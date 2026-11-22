import { notFound } from "next/navigation"
import { FirebasePreview } from "./preview"

export default function FirebasePreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <FirebasePreview />
}
