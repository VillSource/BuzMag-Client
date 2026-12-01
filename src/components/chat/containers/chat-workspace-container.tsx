import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { MessageSquareIcon } from "lucide-react"
import type { ChatAttachmentItem } from "@/adapters/types"
import { ChatConversationList } from "@/components/chat/chat-conversation-list"
import { ChatThreadView } from "@/components/chat/chat-thread-view"
import { useImmersiveMobileShell } from "@/components/shell/shell-chrome-context"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  useChatConversationsQuery,
  useChatMessagesQuery,
  useMarkConversationReadMutation,
  useSendMessageMutation,
} from "@/hooks/use-chat-queries"
import { useIsMobile } from "@/hooks/use-mobile"

export interface ChatWorkspaceContainerProps {
  conversationId?: string
}

export function ChatWorkspaceContainer({
  conversationId,
}: ChatWorkspaceContainerProps) {
  const isMobile = useIsMobile()
  const navigate = useNavigate()

  const isMobileThreadOpen = isMobile && Boolean(conversationId)
  useImmersiveMobileShell(isMobileThreadOpen)

  const conversationsQuery = useChatConversationsQuery()
  const conversations = React.useMemo(
    () => conversationsQuery.data ?? [],
    [conversationsQuery.data]
  )

  const activeConversation = React.useMemo(
    () =>
      conversationId
        ? conversations.find((conv) => conv.id === conversationId)
        : undefined,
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
      if (!activeConversation) {
        return
      }
      sendMessageMutation.mutate({
        conversationId: activeConversation.id,
        text: payload.text,
        attachments: payload.attachments,
      })
    },
    [activeConversation, sendMessageMutation]
  )

  if (conversationsQuery.isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-full min-h-0 flex-1 gap-4 p-4 animate-in fade-in-0 duration-200"
      >
        <div className="flex w-full flex-col gap-3 md:w-72 md:shrink-0">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-24" />
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Spinner className="size-3.5" />
              <span>Loading chats...</span>
            </div>
          </div>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
        <div className="hidden flex-1 flex-col gap-3 md:flex">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="flex-1 w-full" />
        </div>
      </div>
    )
  }

  if (isMobile) {
    if (conversationId && activeConversation) {
      return (
        <ChatThreadView
          key={activeConversation.id}
          conversation={activeConversation}
          messages={messagesQuery.data ?? []}
          isLoadingMessages={messagesQuery.isLoading}
          isSending={sendMessageMutation.isPending}
          showBackButton
          onBack={handleBackToList}
          onSendMessage={handleSendMessage}
        />
      )
    }

    return (
      <ChatConversationList
        conversations={conversations}
        activeConversationId={conversationId}
        onSelectConversation={handleSelectConversation}
      />
    )
  }

  return (
    <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
      <ResizablePanel defaultSize={300} minSize={240} maxSize={420}>
        <ChatConversationList
          conversations={conversations}
          activeConversationId={activeConversation?.id}
          onSelectConversation={handleSelectConversation}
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
              messages={messagesQuery.data ?? []}
              isLoadingMessages={messagesQuery.isLoading}
              isSending={sendMessageMutation.isPending}
              onSendMessage={handleSendMessage}
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-6">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MessageSquareIcon />
                </EmptyMedia>
                <EmptyTitle>Select a conversation</EmptyTitle>
                <EmptyDescription>
                  Choose a thread from the list to view messages. Unread threads
                  stay unread until you open them.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
