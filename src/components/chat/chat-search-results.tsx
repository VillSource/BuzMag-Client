import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertCircleIcon, MessageSquareIcon, RefreshCwIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formatMessageDateTime } from "@/lib/chat/chat-formatters"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

function SearchResultRow({
  msg,
  authorName,
  channelTitle,
  isActive,
  onPick,
}: Readonly<{
  msg: NormalizedChatMessage
  authorName: string
  channelTitle: string
  isActive: boolean
  onPick: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <button
      type="button"
      onClick={onPick}
      className={`flex w-full min-w-0 flex-col gap-1 rounded-lg border p-2.5 text-left transition-colors ${
        isActive ? "bg-accent" : "hover:bg-accent/60"
      }`}
    >
      <div className="flex w-full min-w-0 items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-semibold text-foreground">{authorName}</span>
          <Badge variant="outline" className="max-w-36 shrink-0 truncate">
            {channelTitle}
          </Badge>
        </div>
        <span className="shrink-0 whitespace-nowrap text-muted-foreground">
          {formatMessageDateTime(msg.createdAtUtc)}
        </span>
      </div>
      <p className="line-clamp-2 break-words text-sm text-muted-foreground">
        {msg.body || chatExtraT("chatExtra.text.sharedAttachment")}
      </p>
    </button>
  )
}

export function SearchResultsBody({
  trimmedQuery,
  isLoading,
  isError,
  results,
  selectedIndex,
  channelMap,
  getUserSummary,
  onRetry,
  onPick,
}: Readonly<{
  trimmedQuery: string
  isLoading: boolean
  isError: boolean
  results: NormalizedChatMessage[]
  selectedIndex: number
  channelMap: Map<string, string>
  getUserSummary: (userId: string) => ChatUserSummary
  onRetry: () => void
  onPick: (channelId: string, messageId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (trimmedQuery.length < 2) {
    return (
      <p className="py-12 text-center text-xs text-muted-foreground">
        {trimmedQuery.length === 0
          ? chatExtraT("chatExtra.text.searchKeywords")
          : chatExtraT("chatExtra.text.searchMinimum")}
      </p>
    )
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
        <Spinner className="size-4" />
        <span>{chatExtraT("chatExtra.text.searching", { defaultValue: "Searching..." })}</span>
      </div>
    )
  }
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="size-4" />
        <AlertTitle>
          {chatExtraT("chatExtra.text.search_failed", { defaultValue: "Search failed" })}
        </AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {chatExtraT("chatExtra.text.unable_to_search_messages_right_now", {
              defaultValue: "Unable to search messages right now.",
            })}
          </span>
          <div>
            <Button size="xs" variant="outline" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              {chatExtraT("chatExtra.text.retry", { defaultValue: "Retry" })}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    )
  }
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center text-muted-foreground">
        <MessageSquareIcon className="size-7 opacity-50" />
        <p className="text-sm font-medium text-foreground">
          {chatExtraT("chatExtra.text.no_matching_messages", {
            defaultValue: "No matching messages",
          })}
        </p>
      </div>
    )
  }

  return (
    <>
      {results.map((msg, idx) => (
        <SearchResultRow
          key={msg.id}
          msg={msg}
          authorName={getUserSummary(msg.authorUserId).name}
          channelTitle={channelMap.get(msg.channelId) ?? chatExtraT("chatExtra.text.conversation")}
          isActive={idx === selectedIndex}
          onPick={() => onPick(msg.channelId, msg.id)}
        />
      ))}
    </>
  )
}
