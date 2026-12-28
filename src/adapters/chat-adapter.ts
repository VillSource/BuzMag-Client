import { INITIAL_CONVERSATIONS, INITIAL_MESSAGES } from "@/adapters/chat-mock-data"
import { simulateLatency } from "@/adapters/delay"
import type { ChatAttachmentItem, ChatConversation, ChatMessageItem } from "@/adapters/types"

export interface SendMessageInput {
  conversationId: string
  text: string
  attachments?: ChatAttachmentItem[]
}

export interface IChatAdapter {
  getConversations(): Promise<ChatConversation[]>
  getMessages(conversationId: string): Promise<ChatMessageItem[]>
  sendMessage(input: SendMessageInput): Promise<ChatMessageItem>
  markConversationRead(conversationId: string): Promise<void>
}

export class MockChatAdapter implements IChatAdapter {
  private nextMessageNumber = 0
  private conversations: ChatConversation[] = structuredClone(INITIAL_CONVERSATIONS)
  private messagesByConversation: Record<string, ChatMessageItem[]> =
    structuredClone(INITIAL_MESSAGES)

  async getConversations(): Promise<ChatConversation[]> {
    await simulateLatency(220)
    return structuredClone(this.conversations)
  }

  async getMessages(conversationId: string): Promise<ChatMessageItem[]> {
    await simulateLatency(180)
    return structuredClone(this.messagesByConversation[conversationId] ?? [])
  }

  async sendMessage(input: SendMessageInput): Promise<ChatMessageItem> {
    await simulateLatency(120)
    const now = new Date()
    const formattedTime = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })

    const newMessage: ChatMessageItem = {
      id: `msg-${now.getTime()}-${this.nextMessageNumber++}`,
      conversationId: input.conversationId,
      senderId: "u-me",
      senderName: "Morgan Lee",
      senderInitials: "ML",
      isMe: true,
      text: input.text,
      timestamp: formattedTime,
      dateGroup: "Today",
      attachments:
        input.attachments && input.attachments.length > 0
          ? structuredClone(input.attachments)
          : undefined,
      status: "sent",
    }

    const existing = this.messagesByConversation[input.conversationId] ?? []
    this.messagesByConversation[input.conversationId] = [...existing, newMessage]

    const preview =
      input.text.trim() || (input.attachments?.[0] ? `Attached ${input.attachments[0].title}` : "")

    this.conversations = this.conversations.map((conv) =>
      conv.id === input.conversationId
        ? {
            ...conv,
            lastMessagePreview: preview,
            lastMessageAt: formattedTime,
            unreadCount: 0,
          }
        : conv
    )

    return structuredClone(newMessage)
  }

  async markConversationRead(conversationId: string): Promise<void> {
    this.conversations = this.conversations.map((conv) =>
      conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
    )
  }
}
