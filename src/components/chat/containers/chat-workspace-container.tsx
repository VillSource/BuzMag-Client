import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type {
  ChatAttachmentItem,
  ChatConversation,
  ChatMessageItem,
} from "@/adapters/types"
import { ChatConversationList } from "@/components/chat/chat-conversation-list"
import { ChatThreadView } from "@/components/chat/chat-thread-view"
import {
  ChatEmptyThreadState,
  ChatWorkspaceSkeleton,
} from "@/components/chat/chat-workspace-states"
import { useImmersiveMobileShell } from "@/components/shell/shell-chrome-context"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  useChatConversationsQuery,
  useChatMessagesQuery,
  useMarkConversationReadMutation,
  useSendMessageMutation,
} from "@/hooks/use-chat-queries"
import { useIsMobile } from "@/hooks/use-mobile"

interface DesktopChatSplitViewProps {
  conversations: ChatConversation[]
  activeConversation?: ChatConversation
  messages: ChatMessageItem[]
  isLoadingMessages: boolean
  isSending: boolean
  onSelectConversation: (conversationId: string) => void
  onSendMessage: (payload: {
    text: string
    attachments?: ChatAttachmentItem[]
  }) => void
}

function DesktopChatSplitView({
  conversations,
  activeConversation,
  messages,
  isLoadingMessages,
  isSending,
  onSelectConversation,
  onSendMessage,
}: DesktopChatSplitViewProps) {
  return (
    <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
      <ResizablePanel defaultSize={300} minSize={240} maxSize={420}>
        <ChatConversationList
          conversations={conversations}
          activeConversationId={activeConversation?.id}
          onSelectConversation={onSelectConversation}
        />
      </ResizablePanel>

      <ResizableHandle withHandle />

      <ResizablePanel>
        {activeConversation ? (
          <div
            key={activeConversation.id}
            className="flex h-full min-h-0 flex-1 flex-col animate-in fade-in-0 duration-200"
          >
            <ChatThreadView
              conversation={activeConversation}
              messages={messages}
              isLoadingMessages={isLoadingMessages}
              isSending={isSending}
              onSendMessage={onSendMessage}
            />
          </div>
        ) : (
          <ChatEmptyThreadState />
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

export interface ChatWorkspaceContainerProps {
  conversationId?: string
}

export function ChatWorkspaceContainer({
  conversationId,
}: ChatWorkspaceContainerProps) {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  useImmersiveMobileShell(isMobile && Boolean(conversationId))

  const conversationsQuery = useChatConversationsQuery()
  const conversations = React.useMemo(
    () => conversationsQuery.data ?? [],
    [conversationsQuery.data]
  )
  const activeConversation = React.useMemo(
    () => conversations.find((conv) => conv.id === conversationId),
    [conversations, conversationId]
  )

  const messagesQuery = useChatMessagesQuery(activeConversation?.id)
  const sendMessageMutation = useSendMessageMutation()
  const { mutate: markConversationRead } = useMarkConversationReadMutation()

  const activeConversationId = activeConversation?.id
  const activeUnreadCount = activeConversation?.unreadCount ?? 0

  React.useEffect(() => {
    if (activeConversationId && activeUnreadCount > 0) {
      markConversationRead(activeConversationId)
    }
  }, [activeConversationId, activeUnreadCount, markConversationRead])

  const handleSelectConversation = React.useCallback(
    (nextId: string) => {
      void navigate({
        to: "/chat/$conversationId",
        params: { conversationId: nextId },
      })
    },
    [navigate]
  )

  const handleBackToList = React.useCallback(() => {
    void navigate({ to: "/chat" })
  }, [navigate])

  const handleSendMessage = React.useCallback(
    (payload: { text: string; attachments?: ChatAttachmentItem[] }) => {
      if (!activeConversationId) {
        return
      }
      sendMessageMutation.mutate({
        conversationId: activeConversationId,
        text: payload.text,
        attachments: payload.attachments,
      })
    },
    [activeConversationId, sendMessageMutation]
  )

  if (conversationsQuery.isLoading) {
    return <ChatWorkspaceSkeleton />
  }

  const messages = messagesQuery.data ?? []

  if (isMobile) {
    return activeConversation ? (
      <ChatThreadView
        key={activeConversation.id}
        conversation={activeConversation}
        messages={messages}
        isLoadingMessages={messagesQuery.isLoading}
        isSending={sendMessageMutation.isPending}
        showBackButton
        onBack={handleBackToList}
        onSendMessage={handleSendMessage}
      />
    ) : (
      <ChatConversationList
        conversations={conversations}
        activeConversationId={conversationId}
        onSelectConversation={handleSelectConversation}
      />
    )
  }

  return (
    <DesktopChatSplitView
      conversations={conversations}
      activeConversation={activeConversation}
      messages={messages}
      isLoadingMessages={messagesQuery.isLoading}
      isSending={sendMessageMutation.isPending}
      onSelectConversation={handleSelectConversation}
      onSendMessage={handleSendMessage}
    />
  )
}
