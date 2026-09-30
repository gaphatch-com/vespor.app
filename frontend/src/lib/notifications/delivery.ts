import { prisma } from "@/lib/prisma"

export const DELIVERY_KINDS = ["class", "task", "attendance", "digest"] as const
export type DeliveryKind = (typeof DELIVERY_KINDS)[number]

// The narrow slice of the Prisma client this needs, so tests can pass a fake.
export type DeliveryDb = {
  pushDelivery: {
    create(args: {
      data: { userId: string; kind: string; refKey: string }
    }): Promise<unknown>
  }
}

/**
 * Claim the right to send one notification. Insert-first: the unique key
 * (userId, kind, refKey) makes this a compare-and-set, so overlapping cron
 * runs and retries cannot both win. Returns true if the caller should send,
 * false if someone already claimed it.
 *
 * refKey identifies the occurrence, not just the item: a class slot recurs
 * weekly, so use `${slotId}:${localDate}`.
 */
export async function claimDelivery(
  userId: string,
  kind: DeliveryKind,
  refKey: string,
  db: DeliveryDb = prisma
): Promise<boolean> {
  try {
    await db.pushDelivery.create({ data: { userId, kind, refKey } })
    return true
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return false
    throw err
  }
}

export type ReleaseDb = {
  pushDelivery: {
    deleteMany(args: {
      where: { userId: string; kind: string; refKey: string }
    }): Promise<unknown>
  }
}

/**
 * Give a claim back. Called when a send failed outright (every device errored),
 * so the next cron run can try again instead of the reminder being lost. A
 * reminder whose window has passed simply stops being planned.
 */
export async function releaseDelivery(
  userId: string,
  kind: DeliveryKind,
  refKey: string,
  db: ReleaseDb = prisma
): Promise<void> {
  await db.pushDelivery.deleteMany({ where: { userId, kind, refKey } })
}
