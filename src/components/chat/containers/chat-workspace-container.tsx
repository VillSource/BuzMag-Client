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

function ChatWorkspaceOverlays({ ws }: { ws: ChatWorkspaceState }) {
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
  showBackButton,
}: {
  ws: ChatWorkspaceState
  showBackButton: boolean
}) {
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
      typingLabel={ws.typingLabel}
      hasMoreMessages={ws.thread.hasMore}
      isLoadingOlder={ws.thread.isLoadingOlder}
      isLoadingMessages={ws.thread.isLoading}
      isSending={ws.isSending}
      showBackButton={showBackButton}
      mentionableUsers={mentionableUsers}
      getUserSummary={ws.directory.getUserSummary}
      onBack={ws.handleBackToList}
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

export function ChatWorkspaceContainer({
  conversationId,
  highlightedMessageId,
}: ChatWorkspaceContainerProps) {
  const isMobile = useIsMobile()
  const ws = useChatWorkspace({ conversationId, highlightedMessageId })
  useImmersiveMobileShell(isMobile && Boolean(conversationId))

  if (ws.isLoadingChannels) {
    return <ChatWorkspaceSkeleton />
  }

  const sidebar = (
    <ChatConversationList
      conversations={ws.conversations}
      activeConversationId={conversationId}
      typingChannelIds={ws.typingChannelIds}
      onSelectConversation={(id) => ws.selectConversation(id)}
      onOpenCreateChannel={() => ws.dialogs.setCreateOpen(true)}
      onOpenNewDm={() => ws.dialogs.setDmOpen(true)}
      onOpenDiscover={() => ws.dialogs.setDiscoverOpen(true)}
      onOpenSearch={() => ws.dialogs.setSearchOpen(true)}
    />
  )

  return (
    <>
      {isMobile ? (
        ws.activeConversation ? (
          <ActiveChatThreadPane ws={ws} showBackButton />
        ) : (
          sidebar
        )
      ) : (
        <ResizablePanelGroup
          orientation="horizontal"
          className="min-h-0 flex-1"
        >
          <ResizablePanel defaultSize={310} minSize={250} maxSize={430}>
            {sidebar}
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel>
            <ActiveChatThreadPane ws={ws} showBackButton={false} />
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      <ChatWorkspaceOverlays ws={ws} />
    </>
  )
}
