"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { CertStatus } from "@/lib/certifications"

export type Certification = {
  id: string
  name: string
  issuer: string | null
  issueDate: string | null
  expiryDate: string | null
  credentialUrl: string | null
  status: CertStatus
  createdAt: string
  updatedAt: string
}

export type CertificationInput = {
  name: string
  issuer?: string
  issueDate?: string
  expiryDate?: string
  credentialUrl?: string
}

async function fetchCertifications(): Promise<Certification[]> {
  const res = await fetch("/api/certifications")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load certifications")
  return res.json()
}

export function useCertifications() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["certifications", user?.id],
    queryFn: fetchCertifications,
    staleTime: 60 * 1000,
  })
}

export function useCreateCertification() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: CertificationInput) => {
      const res = await fetch("/api/certifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add certification")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["certifications", user?.id] }),
  })
}

export function useDeleteCertification() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/certifications/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete certification")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["certifications", user?.id] }),
  })
}
