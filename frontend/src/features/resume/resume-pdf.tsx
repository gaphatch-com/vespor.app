// ATS-friendly resume PDF, built with @react-pdf/renderer (pure JS — no
// LaTeX/system binary needed, works in a plain Node serverless function).
// "ATS-friendly" here means: single column, plain-text section headers, no
// tables/multi-column layout that would scramble an ATS parser's reading
// order, and no text-in-images — every word here is real, selectable PDF
// text using the built-in Helvetica font (no custom font embedding needed).
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer"
import type { CertStatus } from "@/features/skills/certifications"

export type ResumeProfileData = {
  fullName: string | null
  email: string | null
  phone: string | null
  location: string | null
  linkedin: string | null
  github: string | null
  website: string | null
  summary: string | null
} | null

export type ResumeEducationData = {
  institution: string
  degree: string
  fieldOfStudy: string | null
  startDate: string | null
  endDate: string | null
  gpa: string | null
}

export type ResumeExperienceData = {
  company: string
  title: string
  location: string | null
  startDate: string | null
  endDate: string | null
  current: boolean
  bullets: string[]
}

export type ResumeProjectData = {
  name: string
  description: string | null
  techStack: string[]
  link: string | null
}

export type ResumeSkillData = { name: string; level: string }
export type ResumeCertData = {
  name: string
  issuer: string | null
  status: CertStatus
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 36,
    paddingHorizontal: 42,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  contactLine: { fontSize: 9.5, color: "#333333", marginBottom: 10 },
  summary: { fontSize: 10, marginBottom: 12, lineHeight: 1.4 },
  section: { marginBottom: 10 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
    paddingBottom: 2,
    marginBottom: 6,
  },
  entry: { marginBottom: 7 },
  entryHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 1,
  },
  entryTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold" },
  entryDates: { fontSize: 9.5, color: "#333333" },
  entrySubtitle: { fontSize: 10, color: "#333333", marginBottom: 2 },
  bullet: { fontSize: 9.5, marginBottom: 1.5, lineHeight: 1.35 },
  skillsRow: { fontSize: 10, lineHeight: 1.5 },
  certRow: { fontSize: 9.5, marginBottom: 2 },
})

function formatRange(
  start: string | null,
  end: string | null,
  current?: boolean
) {
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric" })
  const left = start ? fmt(start) : ""
  const right = current ? "Present" : end ? fmt(end) : ""
  if (!left && !right) return ""
  return `${left} – ${right}`
}

export function ResumePdfDocument({
  profile,
  education,
  experience,
  projects,
  skills,
  certifications,
}: {
  profile: ResumeProfileData
  education: ResumeEducationData[]
  experience: ResumeExperienceData[]
  projects: ResumeProjectData[]
  skills: ResumeSkillData[]
  certifications: ResumeCertData[]
}) {
  const contactParts = [
    profile?.email,
    profile?.phone,
    profile?.location,
    profile?.linkedin,
    profile?.github,
    profile?.website,
  ].filter(Boolean)

  return (
    <Document title={`${profile?.fullName ?? "Resume"}`}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{profile?.fullName || "Your Name"}</Text>
        {contactParts.length > 0 ? (
          <Text style={styles.contactLine}>{contactParts.join(" · ")}</Text>
        ) : null}
        {profile?.summary ? (
          <Text style={styles.summary}>{profile.summary}</Text>
        ) : null}

        {education.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Education</Text>
            {education.map((e, i) => (
              <View key={i} style={styles.entry}>
                <View style={styles.entryHeaderRow}>
                  <Text style={styles.entryTitle}>{e.institution}</Text>
                  <Text style={styles.entryDates}>
                    {formatRange(e.startDate, e.endDate)}
                  </Text>
                </View>
                <Text style={styles.entrySubtitle}>
                  {[e.degree, e.fieldOfStudy].filter(Boolean).join(", ")}
                  {e.gpa ? ` · GPA: ${e.gpa}` : ""}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {experience.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Experience</Text>
            {experience.map((e, i) => (
              <View key={i} style={styles.entry}>
                <View style={styles.entryHeaderRow}>
                  <Text style={styles.entryTitle}>
                    {e.title} · {e.company}
                  </Text>
                  <Text style={styles.entryDates}>
                    {formatRange(e.startDate, e.endDate, e.current)}
                  </Text>
                </View>
                {e.location ? (
                  <Text style={styles.entrySubtitle}>{e.location}</Text>
                ) : null}
                {e.bullets.map((b, bi) => (
                  <Text key={bi} style={styles.bullet}>
                    • {b}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {projects.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Projects</Text>
            {projects.map((p, i) => (
              <View key={i} style={styles.entry}>
                <Text style={styles.entryTitle}>
                  {p.name}
                  {p.link ? ` — ${p.link}` : ""}
                </Text>
                {p.description ? (
                  <Text style={styles.bullet}>{p.description}</Text>
                ) : null}
                {p.techStack.length > 0 ? (
                  <Text style={styles.entrySubtitle}>
                    {p.techStack.join(", ")}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {skills.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <Text style={styles.skillsRow}>
              {skills.map((s) => `${s.name} (${s.level})`).join("  ·  ")}
            </Text>
          </View>
        ) : null}

        {certifications.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Certifications</Text>
            {certifications
              .filter((c) => c.status !== "expired")
              .map((c, i) => (
                <Text key={i} style={styles.certRow}>
                  {c.name}
                  {c.issuer ? ` — ${c.issuer}` : ""}
                </Text>
              ))}
          </View>
        ) : null}
      </Page>
    </Document>
  )
}
