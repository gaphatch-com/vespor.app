// Shared application types. These mirror the core DB tables and are refined
// as the Prisma schema lands (Sprint 1 Day 2).

export type Plan = "free" | "pro"
export type UserMode = "student" | "teacher" | "institution"
export type StudyYear = "1" | "2" | "3" | "4" | "PG"
export type TaskPriority = "low" | "medium" | "high"
export type TaskStatus = "pending" | "completed"
export type AttendanceStatus = "present" | "absent" | "late"

export interface User {
  id: string
  clerkId: string
  email: string
  name?: string | null
  avatarUrl?: string | null
  mode: UserMode
  plan: Plan
  streak: number
  storageUsed: number
  createdAt: string
  updatedAt: string
}

export interface StudentProfile {
  id: string
  userId: string
  universityId?: string | null
  branch?: string | null
  year?: StudyYear | null
  batch?: string | null
}

export interface University {
  id: string
  name: string
  city?: string | null
  state?: string | null
}

export interface Subscription {
  id: string
  userId: string
  plan: Plan
  status: string
  expiresAt?: string | null
}

export interface Subject {
  id: string
  userId: string
  name: string
  code?: string | null
  color: string
  creditHours?: number | null
  masteryScore: number
  targetGrade?: string | null
  isActive: boolean
}

export interface Note {
  id: string
  userId: string
  subjectId?: string | null
  title: string
  content: unknown // TipTap JSON
  pinned: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  userId: string
  subjectId?: string | null
  title: string
  description?: string | null
  priority: TaskPriority
  status: TaskStatus
  dueDate?: string | null
  completedAt?: string | null
}

export interface AttendanceRecord {
  id: string
  userId: string
  subjectId: string
  date: string
  status: AttendanceStatus
  note?: string | null
}

export interface FlashcardDeck {
  id: string
  userId: string
  subjectId?: string | null
  title: string
  cardCount: number
  createdAt: string
}

export interface Flashcard {
  id: string
  deckId: string
  front: string
  back: string
  difficulty?: string | null
  lastReviewed?: string | null
}

export interface QuizSession {
  id: string
  userId: string
  subjectId?: string | null
  score: number
  total: number
  status: string
  completedAt?: string | null
}

export interface CommunityFile {
  id: string
  uploaderId: string
  universityId?: string | null
  title: string
  subject?: string | null
  branch?: string | null
  fileUrl: string
  isVerified: boolean
  downloads: number
  createdAt: string
}
