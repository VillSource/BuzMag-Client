import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AlertCircleIcon, MessageSquareIcon, RefreshCwIcon } from "lucide-react"
import {
  ChatConversationListHeader,
  type ChatFilterTab,
} from "@/components/chat/chat-conversation-list-header"
import { ConversationRow } from "@/components/chat/chat-conversation-row"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ItemGroup } from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

export interface ChatConversationListProps {
  conversations: ResolvedChatConversation[]
  activeConversationId?: string
  loadingConversationId?: string
  typingChannelIds?: ReadonlySet<string>
  isError?: boolean
  onRetry?: () => void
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

function resolveEmptyCopy(hasSearch: boolean, filter: ChatFilterTab) {
  if (hasSearch) {
    return {
      title: "chat.noMatching",
      description: "chat.noMatchingDescription",
    }
  }
  if (filter === "unread") {
    return {
      title: "chat.allCaughtUp",
      description: "chat.noUnread",
    }
  }
  return {
    title: "chat.noConversations",
    description: "chat.noConversationsDescription",
  }
}

function ConversationListBody({
  conversations,
  activeConversationId,
  loadingConversationId,
  typingChannelIds,
  isError,
  onRetry,
  onSelectConversation,
  filteredConversations,
  search,
  filter,
  onClearFilter,
}: Readonly<
  Pick<
    ChatConversationListProps,
    | "conversations"
    | "activeConversationId"
    | "loadingConversationId"
    | "typingChannelIds"
    | "isError"
    | "onRetry"
    | "onSelectConversation"
  > & {
    filteredConversations: ResolvedChatConversation[]
    search: string
    filter: ChatFilterTab
    onClearFilter: () => void
  }
>) {
  const { t } = useTranslation()
  if (isError && conversations.length === 0) {
    return (
      <div className="p-2">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>{t("chat.loadError")}</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-2">
            <span>{t("chat.checkConnection")}</span>
            {onRetry && (
              <div>
                <Button size="xs" variant="outline" onClick={onRetry}>
                  <RefreshCwIcon className="size-3.5" />
                  {t("chat.retry")}
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (filteredConversations.length === 0) {
    const hasSearch = search.trim().length > 0
    const copy = resolveEmptyCopy(hasSearch, filter)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>{t(copy.title)}</EmptyTitle>
          <EmptyDescription>{t(copy.description)}</EmptyDescription>
        </EmptyHeader>
        {(hasSearch || filter !== "all") && (
          <EmptyContent>
            <Button size="xs" variant="outline" onClick={onClearFilter}>
              {t("chat.clearFilter")}
            </Button>
          </EmptyContent>
        )}
      </Empty>
    )
  }

  return (
    <ItemGroup className="gap-1">
      {filteredConversations.map((conv) => (
        <ConversationRow
          key={conv.id}
          conversation={conv}
          isActive={conv.id === activeConversationId}
          isLoading={conv.id === loadingConversationId}
          isTyping={Boolean(typingChannelIds?.has(conv.id))}
          onSelect={onSelectConversation}
        />
      ))}
    </ItemGroup>
  )
}

export function ChatConversationList(props: Readonly<ChatConversationListProps>) {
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
          <ConversationListBody
            conversations={props.conversations}
            activeConversationId={props.activeConversationId}
            loadingConversationId={props.loadingConversationId}
            typingChannelIds={props.typingChannelIds}
            isError={props.isError}
            onRetry={props.onRetry}
            onSelectConversation={props.onSelectConversation}
            filteredConversations={filteredConversations}
            search={search}
            filter={filter}
            onClearFilter={() => {
              setSearch("")
              setFilter("all")
            }}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
