import Link from "next/link"
import { SUPPORT_EMAIL } from "./legal"

export default function HomePage() {
  return (
    <main>
      <h1>Vespor</h1>
      <p>
        Timetable, attendance, marks and tasks for college students. Vespor is a
        phone app.
      </p>
      <ul>
        <li>
          <Link href="/privacy">Privacy policy</Link>
        </li>
        <li>
          <Link href="/terms">Terms of service</Link>
        </li>
        <li>
          <Link href="/delete-account">Delete your account</Link>
        </li>
        <li>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </li>
      </ul>
    </main>
  )
}
