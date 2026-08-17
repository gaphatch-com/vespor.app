"use client"

import { ChatPanel } from "@/features/ai/components/chat-panel"

// Page chrome only — the chat itself (state, streaming, intent detection,
// composer) lives in the shared ChatPanel so the Life hub can render the
// same chat in a compact card.
export default function ChatPage() {
  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem)] max-w-3xl flex-col gap-3">
      <ChatPanel />
    </div>
  )
}
