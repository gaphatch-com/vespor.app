"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { CertStatus } from "@/features/skills/certifications"
import { fetchDegradable } from "@/lib/degraded"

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

async function fetchCertifications() {
  return fetchDegradable<Certification[]>("/api/certifications", [])
}

export function useCertifications() {
  const query = useQuery({
    queryKey: ["certifications"],
    queryFn: fetchCertifications,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateCertification() {
  const qc = useQueryClient()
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
      qc.invalidateQueries({ queryKey: ["certifications"] }),
  })
}

export function useDeleteCertification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/certifications/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete certification")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["certifications"] }),
  })
}
