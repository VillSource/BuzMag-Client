import * as React from "react"
import { ChatChannelDetailsSheet } from "@/components/chat/chat-channel-details-sheet"
import { ChatConversationList } from "@/components/chat/chat-conversation-list"
import { ChatCreateChannelDialog } from "@/components/chat/chat-create-channel-dialog"
import { ChatDiscoverChannelsDialog } from "@/components/chat/chat-discover-channels-dialog"
import { ChatNewDmDialog } from "@/components/chat/chat-new-dm-dialog"
import { ChatPinnedSheet } from "@/components/chat/chat-pinned-sheet"
import { ChatSearchDialog } from "@/components/chat/chat-search-dialog"
import { ChatThreadView } from "@/components/chat/chat-thread-view"
import {
  ChatEmptyThreadState,
  ChatThreadLoadingState,
  ChatThreadNotFoundState,
  ChatWorkspaceSkeleton,
} from "@/components/chat/chat-workspace-states"
import { useImmersiveMobileShell } from "@/components/shell/shell-chrome-context"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  type ChatWorkspaceState,
  useChatWorkspace,
} from "@/hooks/use-chat-workspace"
import { useIsMobile } from "@/hooks/use-mobile"
import { resolveChannelMentionableUsers } from "@/lib/chat/chat-mentions"

function ChatWorkspaceOverlays({ ws }: Readonly<{ ws: ChatWorkspaceState }>) {
  const { dialogs, directory, activeConversation } = ws

  return (
    <>
      <ChatCreateChannelDialog
        open={dialogs.createOpen}
        onOpenChange={dialogs.setCreateOpen}
        onChannelCreated={(id) => ws.selectConversation(id)}
      />

      <ChatNewDmDialog
        open={dialogs.dmOpen}
        onOpenChange={dialogs.setDmOpen}
        users={directory.users}
        currentUserId={directory.currentUserId}
        isLoadingUsers={directory.isLoadingUsers}
        isUsersError={directory.isUsersError}
        onRetryUsers={() => void directory.refetchUsers()}
        onDmReady={(id) => ws.selectConversation(id)}
      />

      <ChatDiscoverChannelsDialog
        open={dialogs.discoverOpen}
        onOpenChange={dialogs.setDiscoverOpen}
        currentUserId={directory.currentUserId}
        onJoinedChannel={(id) => ws.selectConversation(id)}
      />

      <ChatSearchDialog
        open={dialogs.searchOpen}
        onOpenChange={dialogs.setSearchOpen}
        activeChannelId={activeConversation?.id}
        conversations={ws.conversations}
        getUserSummary={directory.getUserSummary}
        onSelectResult={(channelId, messageId) =>
          ws.selectConversation(channelId, messageId)
        }
      />

      <ChatPinnedSheet
        open={dialogs.pinnedOpen}
        onOpenChange={dialogs.setPinnedOpen}
        channelId={activeConversation?.id}
        getUserSummary={directory.getUserSummary}
        onJumpToMessage={(messageId) => {
          if (activeConversation) {
            ws.selectConversation(activeConversation.id, messageId)
          }
        }}
      />

      <ChatChannelDetailsSheet
        open={dialogs.detailsOpen}
        onOpenChange={dialogs.setDetailsOpen}
        conversation={activeConversation}
        allUsers={directory.users}
        currentUserId={directory.currentUserId}
        getUserSummary={directory.getUserSummary}
        onLeftOrArchived={ws.handleBackToList}
      />
    </>
  )
}

function ActiveChatThreadPane({
  ws,
  conversationId,
  showBackButton,
}: Readonly<{
  ws: ChatWorkspaceState
  conversationId?: string
  showBackButton: boolean
}>) {
  const members = ws.activeConversation?.raw.members
  const mentionableUsers = React.useMemo(
    () =>
      members
        ? resolveChannelMentionableUsers({
            members,
            currentUserId: ws.directory.currentUserId,
            getUserSummary: ws.directory.getUserSummary,
          })
        : [],
    [members, ws.directory.currentUserId, ws.directory.getUserSummary]
  )

  if (!ws.activeConversation) {
    if (ws.effectiveConversationId && ws.isLoadingDetail) {
      return <ChatThreadLoadingState showBackButton={showBackButton} onBack={ws.handleBackToList} />
    }
    if (conversationId) {
      return (
        <ChatThreadNotFoundState
          onBack={ws.handleBackToList}
          onRetry={ws.isDetailError ? () => void ws.refetchDetail() : undefined}
        />
      )
    }
    return <ChatEmptyThreadState />
  }

  return (
    <ChatThreadView
      key={ws.activeConversation.id}
      conversation={ws.activeConversation}
      messages={ws.thread.messages}
      messagesById={ws.thread.messagesById}
      replyParentsById={ws.thread.replyParentsById}
      currentUserId={ws.directory.currentUserId}
      highlightedMessageId={ws.highlightedMessageId}
      urlJumpNonce={ws.urlJumpNonce}
      typingLabel={ws.typingLabel}
      hasMoreMessages={ws.thread.hasMore}
      isLoadingOlder={ws.thread.isLoadingOlder}
      olderLoadError={ws.thread.olderLoadError}
      isLoadingMessages={ws.thread.isLoading}
      isFetchingMessages={ws.thread.isFetching}
      isMessagesError={ws.thread.isError}
      isSending={ws.isSending}
      isEditingMessage={ws.isEditingMessage}
      isDeletingMessage={ws.isDeletingMessage}
      isRestoring={ws.isRestoring}
      isPinning={ws.isPinning}
      showBackButton={showBackButton}
      mentionableUsers={mentionableUsers}
      getUserSummary={ws.directory.getUserSummary}
      onBack={ws.handleBackToList}
      onRetryMessages={() => void ws.thread.refetch()}
      onClearUrlMessageId={ws.clearUrlMessageId}
      onLoadOlder={(targetId) => void ws.thread.loadOlderMessages(targetId)}
      onTyping={ws.typing.notifyTyping}
      onSendMessage={ws.sendChannelMessage}
      onToggleReaction={ws.toggleReaction}
      onEditMessage={ws.editMessage}
      onDeleteMessage={ws.deleteMessage}
      onTogglePin={ws.togglePin}
      onOpenPinned={() => ws.dialogs.setPinnedOpen(true)}
      onOpenSearch={() => ws.dialogs.setSearchOpen(true)}
      onOpenDetails={() => ws.dialogs.setDetailsOpen(true)}
      onRestoreChannel={ws.restoreChannel}
    />
  )
}

export interface ChatWorkspaceContainerProps {
  conversationId?: string
  highlightedMessageId?: string
}

function resolveMobileThreadVisibility(
  ws: ChatWorkspaceState,
  conversationId?: string
): boolean {
  if (ws.isSwitchingConversation || ws.activeConversation) {
    return true
  }
  return Boolean(conversationId && (ws.isLoadingDetail || ws.isDetailError))
}

function resolveLoadingConversationId(ws: ChatWorkspaceState): string | undefined {
  return ws.thread.isLoading || (ws.isSwitchingConversation && ws.isLoadingDetail)
    ? ws.effectiveConversationId
    : undefined
}

export function ChatWorkspaceContainer({
  conversationId,
  highlightedMessageId,
}: Readonly<ChatWorkspaceContainerProps>) {
  const isMobile = useIsMobile()
  const ws = useChatWorkspace({ conversationId, highlightedMessageId })
  const showMobileThread = resolveMobileThreadVisibility(ws, conversationId)
  useImmersiveMobileShell(isMobile && showMobileThread)

  if (ws.isLoadingChannels) {
    return <ChatWorkspaceSkeleton />
  }

  const sidebar = (
    <ChatConversationList
      conversations={ws.conversations}
      activeConversationId={ws.effectiveConversationId}
      loadingConversationId={resolveLoadingConversationId(ws)}
      typingChannelIds={ws.typingChannelIds}
      isError={ws.isChannelsError}
      onRetry={() => void ws.refetchChannels()}
      onSelectConversation={ws.selectConversation}
      onOpenCreateChannel={() => ws.dialogs.setCreateOpen(true)}
      onOpenNewDm={() => ws.dialogs.setDmOpen(true)}
      onOpenDiscover={() => ws.dialogs.setDiscoverOpen(true)}
      onOpenSearch={() => ws.dialogs.setSearchOpen(true)}
    />
  )

  return (
    <>
      {isMobile ? (
        <>
          <div className={showMobileThread ? "hidden" : "flex h-full min-h-0 flex-1 flex-col"}>
            {sidebar}
          </div>
          {showMobileThread && (
            <ActiveChatThreadPane ws={ws} conversationId={conversationId} showBackButton />
          )}
        </>
      ) : (
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize={310} minSize={250} maxSize={430}>
            {sidebar}
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel>
            <ActiveChatThreadPane ws={ws} conversationId={conversationId} showBackButton={false} />
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
      <ChatWorkspaceOverlays ws={ws} />
    </>
  )
}
