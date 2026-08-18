"use client"

import { useEffect, useState } from "react"
import { TaskDialog } from "@/features/tasks/components/task-dialog"
import { SubjectDialog } from "@/features/subjects/components/subject-dialog"

// Global create surfaces. Mounted ONCE in AppShell so ⌘K actions and empty-state
// CTAs on any page can open the same dialog without every page mounting its own
// copy and threading a boolean down to it.
//
// Event naming law: `vespor:action:<verb>-<noun>`. The set below is the complete
// registry — a new opener means adding the event here and handling it here, not
// inventing a name at the call site.

export const NEW_TASK_EVENT = "vespor:action:new-task"
export const NEW_SUBJECT_EVENT = "vespor:action:new-subject"

export function openNewTask() {
  window.dispatchEvent(new CustomEvent(NEW_TASK_EVENT))
}

export function openNewSubject() {
  window.dispatchEvent(new CustomEvent(NEW_SUBJECT_EVENT))
}

export function GlobalActionsHost() {
  const [taskOpen, setTaskOpen] = useState(false)
  const [subjectOpen, setSubjectOpen] = useState(false)

  useEffect(() => {
    function onNewTask() {
      setTaskOpen(true)
    }
    function onNewSubject() {
      setSubjectOpen(true)
    }
    window.addEventListener(NEW_TASK_EVENT, onNewTask)
    window.addEventListener(NEW_SUBJECT_EVENT, onNewSubject)
    return () => {
      window.removeEventListener(NEW_TASK_EVENT, onNewTask)
      window.removeEventListener(NEW_SUBJECT_EVENT, onNewSubject)
    }
  }, [])

  return (
    <>
      <TaskDialog open={taskOpen} onOpenChange={setTaskOpen} />
      <SubjectDialog open={subjectOpen} onOpenChange={setSubjectOpen} />
    </>
  )
}
