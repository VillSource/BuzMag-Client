import { describe, expect, it } from "vitest"
import { INITIAL_CONVERSATIONS, INITIAL_MESSAGES } from "@/adapters/chat-mock-data"

describe("adapters/chat-mock-data", () => {
  it("contains unique conversation IDs with non-empty titles, initials, and participants", () => {
    expect(INITIAL_CONVERSATIONS.length).toBeGreaterThan(0)
    const ids = new Set<string>()

    for (const conv of INITIAL_CONVERSATIONS) {
      expect(conv.id.trim().length).toBeGreaterThan(0)
      expect(ids.has(conv.id)).toBe(false)
      ids.add(conv.id)
      expect(conv.title.trim().length).toBeGreaterThan(0)
      expect(conv.initials.trim().length).toBeGreaterThan(0)
      expect(["direct", "channel"]).toContain(conv.type)
      expect(conv.unreadCount).toBeGreaterThanOrEqual(0)
      expect(conv.participants.length).toBeGreaterThan(0)
    }
  })

  it("maps every message bucket to an existing conversation with unique message IDs", () => {
    const convIds = new Set(INITIAL_CONVERSATIONS.map((c) => c.id))
    const allMessageIds = new Set<string>()

    for (const convId of convIds) {
      expect(INITIAL_MESSAGES[convId]).toBeDefined()
    }

    for (const [convId, messages] of Object.entries(INITIAL_MESSAGES)) {
      expect(convIds.has(convId)).toBe(true)
      for (const msg of messages) {
        expect(msg.conversationId).toBe(convId)
        expect(allMessageIds.has(msg.id)).toBe(false)
        allMessageIds.add(msg.id)
        expect(msg.senderId.trim().length).toBeGreaterThan(0)
        expect(msg.text.trim().length).toBeGreaterThan(0)
      }
    }
  })
})
