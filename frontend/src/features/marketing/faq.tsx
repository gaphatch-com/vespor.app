import { ChevronDown } from "lucide-react"
import { PRO_PRICE } from "@/features/marketing/marketing"
import { filesAndAiEnabled } from "@/lib/beta-scope"

export type FaqItem = { q: string; a: string }
export type FaqGroup = { id: string; title: string; items: FaqItem[] }

// Every answer here must be true of the product today. Plain strings, so the
// same text feeds the page and its FAQPage structured data.
export const FAQ: FaqGroup[] = [
  {
    id: "attendance",
    title: "Attendance and the bunk margin",
    items: [
      {
        q: "How does Vespor count my attendance?",
        a: "Present, late and excused classes count as attended. An absence counts against you. A cancelled class, or one you haven't marked yet, doesn't count either way, so a class you forgot to mark never shows up as an absence.",
      },
      {
        q: "What does “3 classes to spare” mean?",
        a: "It's how many more classes you could miss and still stay at or above your requirement. If you're already below it, Vespor tells you how many classes in a row you need to attend to get back.",
      },
      {
        q: "My college doesn't use 75%. Can I change it?",
        a: "Yes. You set the requirement during setup, and you can set a different one for any subject, or none at all if your college doesn't have one.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Your data",
    items: [
      {
        q: "Who can see my marks and attendance?",
        a: "Only you. Your subjects, marks, attendance and notes are private to your account, and we don't sell your personal data. The privacy policy has the details.",
      },
      {
        q: "Can I delete my account?",
        a: "Yes. You can delete your account and everything in it from the app's settings, or email us and we'll do it for you.",
      },
      {
        q: "Does it work without internet?",
        a: "Yes. Your day, subjects and tasks open from the phone, and anything you mark or add offline syncs when you're back online.",
      },
    ],
  },
  {
    id: "plans",
    title: "Free and Pro",
    items: [
      {
        q: "What's free?",
        a: `Attendance with bunk margins, your timetable and planner, tasks, marks and CGPA, reminders, widgets and offline use. Free covers up to 5 subjects${filesAndAiEnabled() ? ", 1 GB of files and 3 AI generations a day" : ""}.`,
      },
      {
        q: "What does Pro add?",
        a: filesAndAiEnabled()
          ? `Pro is ${PRO_PRICE} a month. It adds the AI exam study plan, unlimited subjects, 10 GB of files, unlimited AI generations and uploads to your college's community library.`
          : `Pro is ${PRO_PRICE} a month. It adds unlimited subjects.`,
      },
      {
        q: "Can I buy Pro now?",
        a: "Not yet. Pro opens after launch. Everyone on the waitlist hears first.",
      },
    ],
  },
  {
    id: "colleges",
    title: "Colleges and grading",
    items: [
      {
        q: "Is my college supported?",
        a: "Yes. There's no list to be on: type your college's name during setup.",
      },
      {
        q: "Which grading scales work?",
        a: "The 10-point scale, percentage marks, the US 4.0 and Canadian 4.3 GPA, the German 5-point scale and UK honours classes. Your CGPA uses the grades your college publishes.",
      },
    ],
  },
  {
    id: "launch",
    title: "Getting the app",
    items: [
      {
        q: "When can I download Vespor?",
        a: "Vespor is invite-only while we test it with students. Join the waitlist and we'll email you when it opens.",
      },
      {
        q: "Is there a web version?",
        a: "No. Vespor is an iPhone and Android app, built for the phone you already carry to class. This website is here to tell you about it.",
      },
    ],
  },
]

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="faq-cards space-y-3">
      {items.map((item) => (
        <details
          key={item.q}
          className="group overflow-hidden rounded-xl border border-m-line bg-m-surface transition-colors open:border-m-mint/50"
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-left text-base font-extrabold text-m-ink hover:bg-m-bg [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown
              className="h-5 w-5 shrink-0 text-m-ink-muted transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <p className="px-6 pb-5 text-m-ink-muted">{item.a}</p>
        </details>
      ))}
    </div>
  )
}
