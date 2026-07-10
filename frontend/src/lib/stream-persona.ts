import type { StudentStream } from "@prisma/client"

// One sentence appended to AI system prompts so examples and terminology match
// the student's stream. null (profile predates streams) is treated as OTHER —
// no persona line, generic behavior unchanged.
const PERSONAS: Partial<Record<StudentStream, string>> = {
  ENGINEERING:
    " The student is an Indian engineering undergrad (B.Tech/B.E.) — prefer engineering examples (code, circuits, machines, math) and semester/GATE-style framing where it fits naturally.",
  MEDICAL:
    " The student is an Indian medical student (MBBS/BDS/allied health) — prefer clinical and human-biology examples, use proper medical terminology with a plain-language gloss, and NEET/prof-exam framing where it fits naturally.",
  COMMERCE:
    " The student is an Indian commerce student (B.Com/BBA/CA) — prefer business, accounting, and economics examples.",
}

export function streamPersona(stream: StudentStream | null): string {
  return (stream && PERSONAS[stream]) || ""
}
