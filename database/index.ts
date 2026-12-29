// @vespor/database — shared Prisma client.
// The frontend (Next.js) has its own copy in src/lib/prisma.ts; the backend
// (Express) and other packages import the singleton from here.

import type { PrismaClient } from "@prisma/client"
import { createPrismaClient } from "./client"

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export { createPrismaClient, poolConfig } from "./client"
export * from "@prisma/client"
