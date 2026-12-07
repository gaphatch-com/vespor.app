"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  dayKey,
  emptyData,
  marksBySlot,
  readPreview,
  sampleData,
  STORAGE_KEY,
  SAMPLE_FILE,
  type Data,
  type Entity,
  type Slot,
  type SlotAttendance,
} from "./model"
const paths = {
  subjects: "subjects",
  tasks: "tasks",
  slots: "class-slots",
  notes: "notes",
  habits: "habits",
  expenses: "expenses",
  holidays: "holidays",
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  key?: string
): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers:
      body instanceof FormData
        ? undefined
        : {
            "Content-Type": "application/json",
            ...(key ? { "Idempotency-Key": key } : {}),
          },
    body:
      body instanceof FormData
        ? body
        : body === undefined
          ? undefined
          : JSON.stringify(body),
  })
  const json = await response.json().catch(() => null)
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Your session has expired. Sign in again."
        : response.status === 503
          ? "This service is not connected. Your change has not been saved."
          : (json?.error ??
            "Couldn't confirm this request. Refresh before retrying.")
    )
  return json as T
}
export function useWorkspace(preview: boolean) {
  const [data, setData] = useState<Data>(emptyData)
  const [ready, setReady] = useState(false)
  const [subjectsLoaded, setSubjectsLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState("")
  const [marks, setMarks] = useState<Record<string, string>>({})
  const inFlight = useRef(false)
  const localFiles = useRef(new Map<string, File>())
  const load = useCallback(async () => {
    if (preview) {
      localFiles.current.set(
        SAMPLE_FILE.id,
        new File([SAMPLE_FILE.text], SAMPLE_FILE.name, { type: "text/plain" })
      )
      try {
        setData(readPreview(localStorage.getItem(STORAGE_KEY)) ?? sampleData())
      } catch {
        setData(sampleData())
        setError(
          "Browser storage is unavailable. Preview changes last for this tab only."
        )
      }
      setReady(true)
      return
    }
    const endpoints = [
      "subjects",
      "tasks",
      "class-slots",
      "notes",
      "habits",
      "expenses",
      "study-sessions",
      "files",
      "marks",
      "attendance/summary",
      "holidays",
    ]
    const [results, [savedMarks]] = await Promise.all([
      Promise.allSettled(endpoints.map((path) => api<unknown>(path))),
      Promise.allSettled([
        api<{ records: SlotAttendance[] }>(`attendance/day?date=${dayKey()}`),
      ]),
    ])
    setData((old) => {
      const next = { ...old }
      const fields: (keyof Data)[] = [
        "subjects",
        "tasks",
        "slots",
        "notes",
        "habits",
        "expenses",
        "sessions",
      ]
      fields.forEach((field, i) => {
        const r = results[i]
        if (r.status === "fulfilled" && Array.isArray(r.value))
          (next[field] as unknown[]) = r.value
      })
      const files = results[7]
      if (files.status === "fulfilled")
        next.files = (files.value as { files: Data["files"] }).files ?? []
      const grades = results[8]
      if (grades.status === "fulfilled")
        next.grades =
          (grades.value as { subjects: Data["grades"] }).subjects ?? []
      const attendance = results[9]
      if (
        attendance.status === "fulfilled" &&
        Array.isArray(attendance.value)
      ) {
        const rows = attendance.value as {
          subjectId: string
          attended: number
          total: number
        }[]
        next.subjects = next.subjects.map((s) => ({
          ...s,
          ...rows.find((r) => r.subjectId === s.id),
        }))
      }
      const holidays = results[10]
      if (holidays.status === "fulfilled" && Array.isArray(holidays.value))
        next.holidays = holidays.value as Data["holidays"]
      return next
    })
    if (savedMarks.status === "fulfilled") {
      setMarks(marksBySlot(savedMarks.value.records))
    }
    const failed = [...results, savedMarks].filter(
      (r) => r.status === "rejected"
    )
    if (failed.length) {
      setError(
        `${failed.length} workspace sections couldn't load. Check your connection or sign-in, then retry.`
      )
    }
    setSubjectsLoaded(
      results[0].status === "fulfilled" && Array.isArray(results[0].value)
    )
    setReady(true)
  }, [preview])
  useEffect(() => {
    void load()
  }, [load])
  useEffect(() => {
    if (!preview || !ready) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, data }))
    } catch {
      setError(
        "Preview couldn't be saved on this device. Keep this tab open to retain your changes."
      )
    }
  }, [data, preview, ready])
  const run = async (work: () => Promise<void>) => {
    if (inFlight.current) return false
    inFlight.current = true
    setBusy(true)
    setError("")
    setSaved("")
    try {
      await work()
      setSaved(preview ? "Saved on this device" : "Saved to your account")
      return true
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't save this change."
      )
      return false
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  async function create(
    entity: Entity,
    values: Record<string, unknown>,
    key: string
  ) {
    return run(async () => {
      if (preview) {
        const row = {
          id: crypto.randomUUID(),
          ...values,
          ...(entity === "tasks" ? { completed: false } : {}),
          ...(entity === "habits" ? { logDates: [] } : {}),
          ...(entity === "notes"
            ? { updatedAt: new Date().toISOString() }
            : {}),
        }
        setData((old) => ({ ...old, [entity]: [row, ...old[entity]] }))
        return
      }
      await api(paths[entity], "POST", values, key)
      await load()
    })
  }
  async function update(
    entity: Entity,
    id: string,
    values: Record<string, unknown>
  ) {
    return run(async () => {
      if (preview) {
        setData((old) => ({
          ...old,
          [entity]: old[entity].map((row) =>
            row.id === id ? { ...row, ...values } : row
          ),
        }))
        return
      }
      await api(
        `${paths[entity]}/${id}`,
        entity !== "subjects" && entity !== "tasks" && entity !== "notes"
          ? "PATCH"
          : "PUT",
        values
      )
      await load()
    })
  }
  async function remove(entity: Entity, id: string) {
    return run(async () => {
      if (preview) {
        setData((old) => ({
          ...old,
          [entity]: old[entity].filter((row) => row.id !== id),
        }))
        return
      }
      await api(`${paths[entity]}/${id}`, "DELETE")
      await load()
    })
  }
  async function habit(id: string, done: boolean) {
    return run(async () => {
      if (preview) {
        setData((old) => ({
          ...old,
          habits: old.habits.map((h) =>
            h.id === id
              ? {
                  ...h,
                  logDates: done
                    ? h.logDates.filter((d) => d !== dayKey())
                    : [...h.logDates, dayKey()],
                }
              : h
          ),
        }))
        return
      }
      await api(`habits/${id}/log/${dayKey()}`, done ? "DELETE" : "POST")
      await load()
    })
  }
  async function mark(slot: Slot, status: string) {
    return run(async () => {
      if (!preview)
        await api(
          "attendance",
          "POST",
          {
            subjectId: slot.subjectId,
            slotId: slot.id,
            date: dayKey(),
            status: status === "CANCELLED" ? null : status,
            sessionStatus: status === "CANCELLED" ? "CANCELLED" : "HELD",
          },
          crypto.randomUUID()
        )
      setMarks((old) => ({ ...old, [slot.id]: status }))
      if (!preview) await load()
    })
  }
  async function logFocus(minutes: number) {
    return run(async () => {
      if (preview)
        setData((old) => ({
          ...old,
          sessions: [
            { date: new Date().toISOString(), minutes },
            ...old.sessions,
          ],
        }))
      else {
        await api("study-sessions", "POST", { minutes }, crypto.randomUUID())
        await load()
      }
    })
  }
  async function upload(file: File) {
    return run(async () => {
      if (preview) {
        const id = crypto.randomUUID()
        localFiles.current.set(id, file)
        setData((old) => ({
          ...old,
          files: [
            { id, name: file.name, size: file.size, mimeType: file.type },
            ...old.files,
          ],
        }))
        return
      }
      const form = new FormData()
      form.set("file", file)
      await api("files", "POST", form)
      await load()
    })
  }
  async function download(id: string, name: string) {
    return run(async () => {
      if (preview) {
        const file = localFiles.current.get(id)
        if (!file)
          throw new Error(
            "Preview file bytes last for this tab only. Upload this file again to download it."
          )
        const url = URL.createObjectURL(file)
        const a = document.createElement("a")
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      } else {
        const result = await api<{ url: string }>(`files/${id}/download`)
        window.open(result.url, "_blank", "noopener,noreferrer")
      }
    })
  }
  async function addExam(
    values: {
      subjectId: string
      title: string
      type: string
      category: "INTERNAL" | "EXTERNAL"
      maxMarks: number
      when: string
    },
    key: string
  ) {
    return run(async () => {
      if (!preview) {
        await api("assessments", "POST", values, key)
        await load()
        return
      }
      setData((old) => {
        const subject = old.subjects.find((s) => s.id === values.subjectId)!
        const grade = old.grades.find((g) => g.subject.id === subject.id) ?? {
          subject,
          result: null,
        }
        const exam = {
          id: key,
          title: values.title,
          type: values.type,
          category: values.category,
          maxMarks: values.maxMarks,
          marksObtained: null,
          scheduledAt: values.when,
        }
        return {
          ...old,
          grades: [
            ...old.grades.filter((g) => g.subject.id !== subject.id),
            { ...grade, assessments: [...(grade.assessments ?? []), exam] },
          ],
        }
      })
    })
  }
  async function grade(
    subjectId: string,
    gradeLetter: string,
    gradeValue: number
  ) {
    return run(async () => {
      if (preview)
        setData((old) => ({
          ...old,
          grades: [
            ...old.grades.filter((g) => g.subject.id !== subjectId),
            {
              subject: old.subjects.find((s) => s.id === subjectId)!,
              result: {
                gradeLetter,
                gradeValue,
                creditsSnapshot:
                  old.subjects.find((s) => s.id === subjectId)?.creditHours ??
                  0,
                countsTowardGpa: true,
              },
            },
          ],
        }))
      else {
        await api(`subject-results/${subjectId}`, "PUT", {
          gradeLetter,
          gradeValue,
        })
        await load()
      }
    })
  }
  return {
    data,
    ready,
    subjectsLoaded,
    busy,
    error,
    saved,
    marks,
    preview,
    load,
    create,
    update,
    remove,
    habit,
    mark,
    logFocus,
    upload,
    download,
    grade,
    addExam,
    setError,
  }
}
export type Workspace = ReturnType<typeof useWorkspace>
