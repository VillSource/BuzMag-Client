import { simulateLatency } from "@/adapters/delay"
import type {
  ChatAttachmentItem,
  ChatConversation,
  ChatMessageItem,
} from "@/adapters/types"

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

const INITIAL_CONVERSATIONS: ChatConversation[] = [
  {
    id: "retail-ops",
    title: "#retail-ops",
    type: "channel",
    subtitle: "14 members · Store rollout coordination",
    initials: "RO",
    online: true,
    unreadCount: 2,
    lastMessagePreview: "Uploaded the updated v3 workflow JSON for review.",
    lastMessageAt: "11:42 AM",
    participants: [
      {
        id: "u-sara",
        name: "Sara Lin",
        initials: "SL",
        role: "Ops Manager",
        online: true,
      },
      {
        id: "u-devon",
        name: "Devon Kim",
        initials: "DK",
        role: "Platform Engineer",
        online: true,
      },
      {
        id: "u-me",
        name: "Morgan Lee",
        initials: "ML",
        role: "Operations Director",
        online: true,
      },
    ],
  },
  {
    id: "sara-lin",
    title: "Sara Lin",
    type: "direct",
    subtitle: "Ops Manager · Active now",
    initials: "SL",
    online: true,
    unreadCount: 1,
    lastMessagePreview: "Can we activate wf-a75e712b before noon?",
    lastMessageAt: "10:18 AM",
    participants: [
      {
        id: "u-sara",
        name: "Sara Lin",
        initials: "SL",
        role: "Ops Manager",
        online: true,
      },
    ],
  },
  {
    id: "workflow-alerts",
    title: "#workflow-alerts",
    type: "channel",
    subtitle: "Automated execution feed",
    initials: "WA",
    online: false,
    unreadCount: 0,
    lastMessagePreview: "Nightly inventory sync completed in 42s.",
    lastMessageAt: "Yesterday",
    participants: [
      {
        id: "u-bot",
        name: "Workflow Bot",
        initials: "WB",
        role: "Automation",
        online: true,
      },
    ],
  },
  {
    id: "devon-kim",
    title: "Devon Kim",
    type: "direct",
    subtitle: "Platform Engineer · Away",
    initials: "DK",
    online: false,
    unreadCount: 0,
    lastMessagePreview: "Sounds good, I'll wire up the REST adapter next sprint.",
    lastMessageAt: "Nov 28",
    participants: [
      {
        id: "u-devon",
        name: "Devon Kim",
        initials: "DK",
        role: "Platform Engineer",
        online: false,
      },
    ],
  },
]

const INITIAL_MESSAGES: Record<string, ChatMessageItem[]> = {
  "retail-ops": [
    {
      id: "m-1",
      conversationId: "retail-ops",
      senderId: "u-devon",
      senderName: "Devon Kim",
      senderInitials: "DK",
      isMe: false,
      text: "Morning everyone! I finished migrating the workflow definitions schema to v3 and verified all approval rules.",
      timestamp: "09:15 AM",
      dateGroup: "Yesterday",
      reactions: [{ emoji: "👍", count: 3, reactedByMe: true }],
    },
    {
      id: "m-2",
      conversationId: "retail-ops",
      senderId: "u-me",
      senderName: "Morgan Lee",
      senderInitials: "ML",
      isMe: true,
      text: "Awesome work Devon. Did the mobile assignment notifications pass QA too?",
      timestamp: "09:22 AM",
      dateGroup: "Yesterday",
      status: "read",
    },
    {
      id: "m-3",
      conversationId: "retail-ops",
      senderId: "u-sara",
      senderName: "Sara Lin",
      senderInitials: "SL",
      isMe: false,
      text: "Yes! Tested on both iOS and Android viewports. Here is the Q4 store rollout checklist and the exported workflow bundle.",
      timestamp: "11:38 AM",
      dateGroup: "Today",
      attachments: [
        {
          id: "att-1",
          title: "Q4-rollout-checklist.pdf",
          description: "PDF · 1.4 MB",
          kind: "file",
        },
        {
          id: "att-2",
          title: "wf-a75e712b-v3.json",
          description: "JSON · 48 KB",
          kind: "file",
        },
      ],
      reactions: [{ emoji: "🎉", count: 2 }],
    },
    {
      id: "m-4",
      conversationId: "retail-ops",
      senderId: "u-sara",
      senderName: "Sara Lin",
      senderInitials: "SL",
      isMe: false,
      text: "Uploaded the updated v3 workflow JSON for review. Ready whenever you give the green light.",
      timestamp: "11:42 AM",
      dateGroup: "Today",
    },
  ],
  "sara-lin": [
    {
      id: "m-s1",
      conversationId: "sara-lin",
      senderId: "u-sara",
      senderName: "Sara Lin",
      senderInitials: "SL",
      isMe: false,
      text: "Hey Morgan, quick check on the Northwind Retail store launch.",
      timestamp: "10:15 AM",
      dateGroup: "Today",
    },
    {
      id: "m-s2",
      conversationId: "sara-lin",
      senderId: "u-sara",
      senderName: "Sara Lin",
      senderInitials: "SL",
      isMe: false,
      text: "Can we activate wf-a75e712b before noon? The regional leads are standing by.",
      timestamp: "10:18 AM",
      dateGroup: "Today",
    },
  ],
  "workflow-alerts": [
    {
      id: "m-w1",
      conversationId: "workflow-alerts",
      senderId: "u-bot",
      senderName: "Workflow Bot",
      senderInitials: "WB",
      isMe: false,
      text: "Nightly inventory sync completed in 42s across 18 warehouses with 0 failed tasks.",
      timestamp: "02:00 AM",
      dateGroup: "Yesterday",
    },
  ],
  "devon-kim": [
    {
      id: "m-d1",
      conversationId: "devon-kim",
      senderId: "u-me",
      senderName: "Morgan Lee",
      senderInitials: "ML",
      isMe: true,
      text: "Let's keep the frontend data adapter cleanly decoupled so we can swap mock data to REST endpoints cleanly.",
      timestamp: "04:10 PM",
      dateGroup: "Nov 28",
      status: "read",
    },
    {
      id: "m-d2",
      conversationId: "devon-kim",
      senderId: "u-devon",
      senderName: "Devon Kim",
      senderInitials: "DK",
      isMe: false,
      text: "Sounds good, I'll wire up the REST adapter next sprint.",
      timestamp: "04:14 PM",
      dateGroup: "Nov 28",
    },
  ],
}

export class MockChatAdapter implements IChatAdapter {
  private conversations: ChatConversation[] = INITIAL_CONVERSATIONS.map((c) => ({
    ...c,
  }))
  private messagesByConversation: Record<string, ChatMessageItem[]> =
    Object.fromEntries(
      Object.entries(INITIAL_MESSAGES).map(([key, list]) => [
        key,
        list.map((m) => ({ ...m })),
      ])
    )

  async getConversations(): Promise<ChatConversation[]> {
    await simulateLatency(220)
    return this.conversations.map((c) => ({ ...c }))
  }

  async getMessages(conversationId: string): Promise<ChatMessageItem[]> {
    await simulateLatency(180)
    return (this.messagesByConversation[conversationId] ?? []).map((m) => ({
      ...m,
    }))
  }

  async sendMessage(input: SendMessageInput): Promise<ChatMessageItem> {
    await simulateLatency(120)
    const now = new Date()
    const formattedTime = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })

    const newMessage: ChatMessageItem = {
      id: `msg-${Date.now()}`,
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
          ? input.attachments
          : undefined,
      status: "sent",
    }

    const existing = this.messagesByConversation[input.conversationId] ?? []
    this.messagesByConversation[input.conversationId] = [...existing, newMessage]

    const preview =
      input.text.trim() ||
      (input.attachments?.[0] ? `Attached ${input.attachments[0].title}` : "")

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

    return newMessage
  }

  async markConversationRead(conversationId: string): Promise<void> {
    this.conversations = this.conversations.map((conv) =>
      conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
    )
  }
}
