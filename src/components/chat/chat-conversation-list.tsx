import * as React from "react"
import { HashIcon, LockIcon, MessageSquareIcon } from "lucide-react"
import {
  ChatConversationListHeader,
  type ChatFilterTab,
} from "@/components/chat/chat-conversation-list-header"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

export interface ChatConversationListProps {
  conversations: ResolvedChatConversation[]
  activeConversationId?: string
  typingChannelIds?: ReadonlySet<string>
  onSelectConversation: (conversationId: string) => void
  onOpenCreateChannel: () => void
  onOpenNewDm: () => void
  onOpenDiscover: () => void
  onOpenSearch: () => void
}

function matchesFilter(
  conv: ResolvedChatConversation,
  filter: ChatFilterTab,
  query: string
): boolean {
  if (filter === "unread" && conv.unreadCount === 0) {
    return false
  }
  if (filter === "channels" && conv.kind !== "channel") {
    return false
  }
  if (filter === "direct" && conv.kind !== "direct") {
    return false
  }
  if (!query) {
    return true
  }
  return (
    conv.title.toLowerCase().includes(query) ||
    conv.lastMessagePreview.toLowerCase().includes(query)
  )
}

function ConversationAvatarIcon({
  conversation,
}: {
  conversation: ResolvedChatConversation
}) {
  if (conversation.kind === "direct") {
    return <>{conversation.initials}</>
  }
  return conversation.isPrivate ? (
    <LockIcon className="size-3.5" />
  ) : (
    <HashIcon className="size-4" />
  )
}

function ConversationRow({
  conversation,
  isActive,
  isTyping,
  onSelect,
}: {
  conversation: ResolvedChatConversation
  isActive: boolean
  isTyping: boolean
  onSelect: (conversationId: string) => void
}) {
  return (
    <Item
      variant={isActive ? "muted" : "default"}
      size="sm"
      render={
        <button
          type="button"
          onClick={() => onSelect(conversation.id)}
          className="text-left hover:bg-accent/60"
        />
      }
    >
      <ItemMedia>
        <ChatPresenceAvatar
          initials={conversation.initials}
          online={conversation.online}
        >
          <ConversationAvatarIcon conversation={conversation} />
        </ChatPresenceAvatar>
      </ItemMedia>

      <ItemContent>
        <ItemTitle className="w-full justify-between">
          <span className="truncate">{conversation.title}</span>
          {conversation.isArchived && (
            <Badge variant="outline" className="text-[10px]">
              Archived
            </Badge>
          )}
        </ItemTitle>
        <ItemDescription
          className={
            isTyping ? "line-clamp-1 font-medium text-primary" : "line-clamp-1"
          }
        >
          {isTyping ? "Typing..." : conversation.lastMessagePreview}
        </ItemDescription>
      </ItemContent>

      <ItemActions className="flex-col items-end gap-1 self-start">
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {conversation.lastMessageAt}
        </span>
        {conversation.unreadCount > 0 && (
          <Badge variant="default">{conversation.unreadCount}</Badge>
        )}
      </ItemActions>
    </Item>
  )
}

export function ChatConversationList(props: ChatConversationListProps) {
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<ChatFilterTab>("all")

  const totalUnread = React.useMemo(
    () => props.conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [props.conversations]
  )

  const filteredConversations = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return props.conversations.filter((conv) => matchesFilter(conv, filter, q))
  }, [props.conversations, filter, search])

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <ChatConversationListHeader
        totalUnread={totalUnread}
        search={search}
        filter={filter}
        onSearchChange={setSearch}
        onFilterChange={setFilter}
        onOpenSearch={props.onOpenSearch}
        onOpenDiscover={props.onOpenDiscover}
        onOpenNewDm={props.onOpenNewDm}
        onOpenCreateChannel={props.onOpenCreateChannel}
      />

      <Separator />

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-2">
          {filteredConversations.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MessageSquareIcon />
                </EmptyMedia>
                <EmptyTitle>No conversations</EmptyTitle>
                <EmptyDescription>
                  Create a channel, start a direct message, or browse public
                  channels.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="gap-1">
              {filteredConversations.map((conv) => (
                <ConversationRow
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === props.activeConversationId}
                  isTyping={Boolean(props.typingChannelIds?.has(conv.id))}
                  onSelect={props.onSelectConversation}
                />
              ))}
            </ItemGroup>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
