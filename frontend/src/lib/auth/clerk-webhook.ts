import { Webhook } from "svix"
import type { WebhookEvent } from "@clerk/nextjs/server"

// Throws unless the signature and timestamp are valid. svix 2 verify() only
// checks and returns nothing, so the event is parsed from the verified body.
export function verifyClerkWebhook(
  secret: string,
  body: string,
  headers: Record<string, string>
): WebhookEvent {
  new Webhook(secret).verify(body, headers)
  return JSON.parse(body) as WebhookEvent
}
