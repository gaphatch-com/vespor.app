import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import type { PoolConfig } from "pg"

// Prisma 7 talks to Postgres through a driver adapter. This is the one place
// the pool is configured for the shared database package (backend, seeds,
// scripts). frontend/src/lib/prisma.ts carries a copy of the same settings.

// Importing this module must work without a database (tests, `next build`, CI):
// the adapter connects on the first query, so a missing URL only fails then,
// at a host name that says what is wrong.
const MISSING_URL =
  "postgresql://unset:unset@database-url-not-set.invalid/unset"

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"])

export function poolConfig(connectionString: string): PoolConfig {
  const url = new URL(connectionString)
  const local = LOCAL_HOSTS.has(url.hostname)
  // pg reads `sslmode` from the URL and treats `require` as full certificate
  // verification, which fails against the Supabase pooler's certificate.
  // Prisma's own engine never verified it, so behaviour is unchanged by default.
  // Set DATABASE_CA (PEM text) to verify the server certificate properly.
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
    // Serverless: every function instance has its own pool, behind the
    // Supabase transaction pooler, so keep it tiny and let idle sockets go.
    // A long-running server (the new backend) can use more.
    max: Number(process.env.DATABASE_POOL_MAX) || (serverless ? 2 : 10),
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    connectionTimeoutMillis: 10_000,
  }
}

export function createPrismaClient(
  options: ConstructorParameters<typeof PrismaClient>[0] extends infer T
    ? Omit<NonNullable<T>, "adapter" | "accelerateUrl">
    : never = {}
): PrismaClient {
  return new PrismaClient({
    ...options,
    adapter: new PrismaPg(poolConfig(process.env.DATABASE_URL || MISSING_URL)),
  })
}
