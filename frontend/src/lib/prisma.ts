import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import type { PoolConfig } from "pg"

// Prisma client singleton — avoids exhausting DB connections during dev hot-reload.
// Server-only: never import this from a client component.
//
// Prisma 7 connects through a driver adapter. The pool settings below mirror
// database/client.ts (poolConfig); keep the two in step.
// Importing this module must work without a database (tests, `next build`, CI):
// the adapter connects on the first query, so a missing URL only fails then,
// at a host name that says what is wrong.
const MISSING_URL =
  "postgresql://unset:unset@database-url-not-set.invalid/unset"

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"])

function poolConfig(connectionString: string): PoolConfig {
  const url = new URL(connectionString)
  const local = LOCAL_HOSTS.has(url.hostname)
  // pg treats sslmode=require as full verification, which the Supabase pooler's
  // certificate fails; Prisma's own engine never verified it. Set DATABASE_CA
  // (PEM text) to verify the server certificate.
  url.searchParams.delete("sslmode")
  const serverless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  )
  return {
    connectionString: url.toString(),
    ssl: local
      ? false
      : process.env.DATABASE_CA
        ? { ca: process.env.DATABASE_CA }
        : { rejectUnauthorized: false },
    // One pool per function instance, behind the Supabase transaction pooler:
    // keep it tiny and let idle sockets go.
    max: Number(process.env.DATABASE_POOL_MAX) || (serverless ? 2 : 10),
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    connectionTimeoutMillis: 10_000,
  }
}

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg(poolConfig(process.env.DATABASE_URL || MISSING_URL)),
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
