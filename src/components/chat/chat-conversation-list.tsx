import * as React from "react"
import { HashIcon, MessageSquareIcon, SearchIcon } from "lucide-react"
import type { ChatConversation } from "@/adapters/types"
import { Avatar, AvatarBadge, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type ChatFilter = "all" | "unread" | "channels"

export interface ChatConversationListProps {
  conversations: ChatConversation[]
  activeConversationId?: string
  onSelectConversation: (conversationId: string) => void
}

export function ChatConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
}: ChatConversationListProps) {
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<ChatFilter>("all")

  const totalUnread = React.useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  )

  const filteredConversations = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return conversations.filter((conv) => {
      if (filter === "unread" && conv.unreadCount === 0) {
        return false
      }
      if (filter === "channels" && conv.type !== "channel") {
        return false
      }
      if (!q) {
        return true
      }
      return (
        conv.title.toLowerCase().includes(q) ||
        conv.lastMessagePreview.toLowerCase().includes(q)
      )
    })
  }, [conversations, filter, search])

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      <div className="flex shrink-0 flex-col gap-3 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Messages</h2>
            {totalUnread > 0 && (
              <Badge variant="secondary">{totalUnread}</Badge>
            )}
          </div>
          <Badge variant="outline">{conversations.length} threads</Badge>
        </div>

        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
          />
        </InputGroup>

        <Tabs
          value={filter}
          onValueChange={(value) => {
            if (value === "unread" || value === "channels") {
              setFilter(value)
            } else {
              setFilter("all")
            }
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread</TabsTrigger>
            <TabsTrigger value="channels">Channels</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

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
                  Try adjusting your search query or filter tab.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="gap-1">
              {filteredConversations.map((conv) => {
                const isActive = conv.id === activeConversationId
                return (
                  <Item
                    key={conv.id}
                    variant={isActive ? "muted" : "default"}
                    size="sm"
                    render={
                      <button
                        type="button"
                        onClick={() => onSelectConversation(conv.id)}
                        className="text-left hover:bg-accent/60"
                      />
                    }
                  >
                    <ItemMedia>
                      <Avatar size="default">
                        <AvatarFallback>
                          {conv.type === "channel" ? (
                            <HashIcon className="size-4" />
                          ) : (
                            conv.initials
                          )}
                        </AvatarFallback>
                        {conv.online && <AvatarBadge />}
                      </Avatar>
                    </ItemMedia>

                    <ItemContent>
                      <ItemTitle className="w-full justify-between">
                        <span className="truncate">{conv.title}</span>
                      </ItemTitle>
                      <ItemDescription className="line-clamp-1">
                        {conv.lastMessagePreview}
                      </ItemDescription>
                    </ItemContent>

                    <ItemActions className="flex-col items-end gap-1 self-start">
                      <span className="text-[11px] whitespace-nowrap text-muted-foreground">
                        {conv.lastMessageAt}
                      </span>
                      {conv.unreadCount > 0 && (
                        <Badge variant="default">{conv.unreadCount}</Badge>
                      )}
                    </ItemActions>
                  </Item>
                )
              })}
            </ItemGroup>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
