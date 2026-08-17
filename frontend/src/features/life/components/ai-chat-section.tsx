import { HubSection } from "@/features/study/components/hub-section"
import { ChatPanel } from "@/features/ai/components/chat-panel"

/**
 * Life hub "Ask Vespor" card: the shared chat, compacted to fit a hub
 * section (fixed height, scrolls internally). ChatPanel owns all chat state
 * and handles its own errors — a failed chat call only toasts and never
 * blanks the rest of the hub.
 */
export function AiChatSection() {
  return (
    <HubSection title="Ask Vespor" href="/ai/chat" linkLabel="Open full chat">
      <ChatPanel compact />
    </HubSection>
  )
}
