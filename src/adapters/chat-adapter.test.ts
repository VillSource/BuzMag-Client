import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MockChatAdapter } from "@/adapters/chat-adapter"
import { INITIAL_CONVERSATIONS, INITIAL_MESSAGES } from "@/adapters/chat-mock-data"

describe("adapters/chat-adapter - MockChatAdapter", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns deep-cloned conversations isolated from caller mutation", async () => {
    const adapter = new MockChatAdapter()
    const promise = adapter.getConversations()
    await vi.runAllTimersAsync()
    const first = await promise

    expect(first).toHaveLength(INITIAL_CONVERSATIONS.length)
    first[0].title = "CORRUPTED"

    const secondPromise = adapter.getConversations()
    await vi.runAllTimersAsync()
    const second = await secondPromise
    expect(second[0].title).not.toBe("CORRUPTED")
  })

  it("returns messages for known conversation and empty array for unknown ID", async () => {
    const adapter = new MockChatAdapter()

    const knownPromise = adapter.getMessages("retail-ops")
    await vi.runAllTimersAsync()
    const known = await knownPromise
    expect(known).toHaveLength(INITIAL_MESSAGES["retail-ops"].length)

    const unknownPromise = adapter.getMessages("does-not-exist")
    await vi.runAllTimersAsync()
    const unknown = await unknownPromise
    expect(unknown).toEqual([])
  })

  it("sends a message, updates conversation preview, and resets unread count", async () => {
    const adapter = new MockChatAdapter()

    const sendPromise = adapter.sendMessage({
      conversationId: "retail-ops",
      text: "Deploying v3 now",
    })
    await vi.runAllTimersAsync()
    const sent = await sendPromise

    expect(sent.isMe).toBe(true)
    expect(sent.status).toBe("sent")
    expect(sent.conversationId).toBe("retail-ops")
    expect(sent.text).toBe("Deploying v3 now")
    expect(sent.attachments).toBeUndefined()

    const convsPromise = adapter.getConversations()
    await vi.runAllTimersAsync()
    const convs = await convsPromise
    const retailOps = convs.find((c) => c.id === "retail-ops")
    expect(retailOps?.lastMessagePreview).toBe("Deploying v3 now")
    expect(retailOps?.unreadCount).toBe(0)
  })

  it("uses first attachment title as preview when message text is whitespace-only", async () => {
    const adapter = new MockChatAdapter()

    const sendPromise = adapter.sendMessage({
      conversationId: "sara-lin",
      text: "   ",
      attachments: [
        {
          id: "att-x",
          title: "rollout.pdf",
          description: "PDF · 2 MB",
          kind: "file",
        },
      ],
    })
    await vi.runAllTimersAsync()
    await sendPromise

    const convsPromise = adapter.getConversations()
    await vi.runAllTimersAsync()
    const convs = await convsPromise
    expect(convs.find((c) => c.id === "sara-lin")?.lastMessagePreview).toBe("Attached rollout.pdf")
  })

  it("marks a single conversation read without affecting others", async () => {
    const adapter = new MockChatAdapter()
    await adapter.markConversationRead("retail-ops")

    const convsPromise = adapter.getConversations()
    await vi.runAllTimersAsync()
    const convs = await convsPromise
    expect(convs.find((c) => c.id === "retail-ops")?.unreadCount).toBe(0)
    expect(convs.find((c) => c.id === "sara-lin")?.unreadCount).toBe(1)
  })

  it("generates unique message IDs when two messages are sent in the same millisecond", async () => {
    vi.setSystemTime(new Date("2026-12-28T10:00:00.000Z"))
    const adapter = new MockChatAdapter()

    const firstPromise = adapter.sendMessage({
      conversationId: "retail-ops",
      text: "First burst message",
    })
    await vi.runAllTimersAsync()
    const first = await firstPromise

    vi.setSystemTime(new Date("2026-12-28T10:00:00.000Z"))
    const secondPromise = adapter.sendMessage({
      conversationId: "retail-ops",
      text: "Second burst message",
    })
    await vi.runAllTimersAsync()
    const second = await secondPromise

    expect(first.id).not.toBe(second.id)
  })

  it("isolates returned sent message from mutating internal adapter state", async () => {
    const adapter = new MockChatAdapter()

    const sendPromise = adapter.sendMessage({
      conversationId: "retail-ops",
      text: "Original text",
    })
    await vi.runAllTimersAsync()
    const sent = await sendPromise

    sent.text = "TAMPERED"

    const messagesPromise = adapter.getMessages("retail-ops")
    await vi.runAllTimersAsync()
    const messages = await messagesPromise
    const stored = messages.find((m) => m.id === sent.id)
    expect(stored?.text).toBe("Original text")
  })
})
