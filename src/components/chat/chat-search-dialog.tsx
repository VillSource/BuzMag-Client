import * as React from "react"
import { MessageSquareIcon, SearchIcon } from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSearchChatMessagesQuery } from "@/hooks/use-chat-queries"
import {
  formatChannelActivityTime,
  formatMessageTimestamp,
} from "@/lib/chat/chat-formatters"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

function SearchResultsBody({
  hasEnoughQuery,
  isLoading,
  results,
  channelMap,
  getUserSummary,
  onPick,
}: {
  hasEnoughQuery: boolean
  isLoading: boolean
  results: NormalizedChatMessage[]
  channelMap: Map<string, string>
  getUserSummary: (userId: string) => ChatUserSummary
  onPick: (channelId: string, messageId: string) => void
}) {
  if (!hasEnoughQuery) {
    return (
      <p className="py-12 text-center text-xs text-muted-foreground">
        Enter keywords to search message history.
      </p>
    )
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
        <Spinner className="size-4" />
        <span>Searching...</span>
      </div>
    )
  }
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center text-muted-foreground">
        <MessageSquareIcon className="size-7 opacity-50" />
        <p className="text-sm font-medium text-foreground">
          No matching messages
        </p>
      </div>
    )
  }

  return (
    <>
      {results.map((msg) => {
        const author = getUserSummary(msg.authorUserId)
        const chTitle = channelMap.get(msg.channelId) ?? "Conversation"
        return (
          <button
            key={msg.id}
            type="button"
            onClick={() => onPick(msg.channelId, msg.id)}
            className="flex flex-col gap-1 rounded-lg border p-2.5 text-left transition-colors hover:bg-accent/60"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-semibold text-foreground">
                  {author.name}
                </span>
                <Badge variant="outline" className="max-w-36 truncate">
                  {chTitle}
                </Badge>
              </div>
              <span className="shrink-0 text-muted-foreground">
                {formatChannelActivityTime(msg.createdAtUtc)}{" "}
                {formatMessageTimestamp(msg.createdAtUtc)}
              </span>
            </div>
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {msg.body || "Shared an attachment"}
            </p>
          </button>
        )
      })}
    </>
  )
}

export interface ChatSearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeChannelId?: string
  conversations: ResolvedChatConversation[]
  getUserSummary: (userId: string) => ChatUserSummary
  onSelectResult: (channelId: string, messageId: string) => void
}

export function ChatSearchDialog({
  open,
  onOpenChange,
  activeChannelId,
  conversations,
  getUserSummary,
  onSelectResult,
}: ChatSearchDialogProps) {
  const [query, setQuery] = React.useState("")
  const [scope, setScope] = React.useState<"all" | "current">("all")
  const effectiveScope = activeChannelId ? scope : "all"

  const searchQuery = useSearchChatMessagesQuery({
    query,
    channelId: effectiveScope === "current" ? activeChannelId : undefined,
    enabled: open,
  })

  const channelMap = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const c of conversations) {
      map.set(c.id, c.title)
    }
    return map
  }, [conversations])

  return (
    <ChatResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Search Messages"
      description="Find messages across conversations you belong to."
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type at least 2 characters to search..."
            className="pl-8"
          />
        </div>

        {activeChannelId && (
          <Tabs
            value={effectiveScope}
            onValueChange={(v) =>
              setScope(v === "current" ? "current" : "all")
            }
          >
            <TabsList>
              <TabsTrigger value="all">All conversations</TabsTrigger>
              <TabsTrigger value="current">Current conversation</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      <ScrollArea className="h-64 rounded-lg border">
        <div className="flex flex-col gap-1.5 p-2.5">
          <SearchResultsBody
            hasEnoughQuery={query.trim().length >= 2}
            isLoading={searchQuery.isLoading}
            results={searchQuery.data ?? []}
            channelMap={channelMap}
            getUserSummary={getUserSummary}
            onPick={(channelId, messageId) => {
              onOpenChange(false)
              onSelectResult(channelId, messageId)
            }}
          />
        </div>
      </ScrollArea>
    </ChatResponsiveModal>
  )
}
