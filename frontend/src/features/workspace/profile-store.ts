import { api } from "./use-workspace"

export type Profile = {
  name: string
  email: string
  stream: string
  universityName: string
  branch: string
  year: string
  batch: string
  rollNumber: string
  timezone: string
  minAttendancePct: string
}

export type Prefs = {
  digestEnabled: boolean
  digestTime: string
  emailEnabled: boolean
  pushEnabled: boolean
  attendanceAlerts: boolean
  taskReminders: boolean
  reminderLeadMinutes: number
}

export const DEFAULT_PREFS: Prefs = {
  digestEnabled: true,
  digestTime: "07:00",
  emailEnabled: false,
  pushEnabled: true,
  attendanceAlerts: true,
  taskReminders: true,
  reminderLeadMinutes: 60,
}

const PROFILE_KEY = "vespor.profile.preview"
const PREFS_KEY = "vespor.prefs.preview"

export function emptyProfile(name = "", email = ""): Profile {
  return {
    name,
    email,
    stream: "",
    universityName: "",
    branch: "",
    year: "",
    batch: "",
    rollNumber: "",
    timezone: "Asia/Kolkata",
    minAttendancePct: "75",
  }
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

type MeResponse = {
  name?: string | null
  email?: string
  studentProfile?: {
    stream?: string | null
    branch?: string | null
    year?: number | null
    batch?: string | null
    rollNumber?: string | null
    timezone?: string
    minAttendancePct?: number | null
    university?: { name: string } | null
  } | null
}

export async function loadProfile(
  preview: boolean,
  name: string
): Promise<Profile> {
  if (preview) return readLocal(PROFILE_KEY, emptyProfile(name))
  const me = await api<MeResponse>("user/me")
  const p = me.studentProfile
  return {
    name: me.name ?? name,
    email: me.email ?? "",
    stream: p?.stream ?? "",
    universityName: p?.university?.name ?? "",
    branch: p?.branch ?? "",
    year: p?.year ? String(p.year) : "",
    batch: p?.batch ?? "",
    rollNumber: p?.rollNumber ?? "",
    timezone: p?.timezone ?? "Asia/Kolkata",
    minAttendancePct:
      p?.minAttendancePct === null || p?.minAttendancePct === undefined
        ? ""
        : String(p.minAttendancePct),
  }
}

/** The PATCH body for a form: cleared fields go up as null so they clear. */
export function profilePatch(p: Profile) {
  const text = (v: string) => (v.trim() ? v.trim() : null)
  return {
    name: p.name.trim(),
    ...(p.stream ? { stream: p.stream } : {}),
    universityName: text(p.universityName),
    branch: text(p.branch),
    year: p.year ? Number(p.year) : null,
    batch: text(p.batch),
    rollNumber: text(p.rollNumber),
    timezone: p.timezone,
    minAttendancePct: p.minAttendancePct ? Number(p.minAttendancePct) : null,
  }
}

export async function saveProfile(preview: boolean, p: Profile) {
  if (preview) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p))
    return
  }
  await api("user/me", "PATCH", profilePatch(p))
}

export async function loadPrefs(preview: boolean): Promise<Prefs> {
  if (preview) return readLocal(PREFS_KEY, DEFAULT_PREFS)
  return {
    ...DEFAULT_PREFS,
    ...(await api<Partial<Prefs>>("notification-prefs")),
  }
}

export async function savePrefs(preview: boolean, prefs: Prefs) {
  if (preview) {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    return
  }
  await api("notification-prefs", "PUT", {
    digestEnabled: prefs.digestEnabled,
    digestTime: prefs.digestTime,
    emailEnabled: prefs.emailEnabled,
    pushEnabled: prefs.pushEnabled,
    attendanceAlerts: prefs.attendanceAlerts,
    taskReminders: prefs.taskReminders,
    reminderLeadMinutes: prefs.reminderLeadMinutes,
  })
}
