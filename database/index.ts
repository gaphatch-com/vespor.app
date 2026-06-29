// @scholr/database — shared Prisma client.
// The frontend (Next.js) imports `@prisma/client` directly via src/lib/prisma.ts;
// the backend (Express) and other packages can import the singleton from here.

import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export * from "@prisma/client"
