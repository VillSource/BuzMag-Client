import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SearchIcon } from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { SearchResultsBody } from "@/components/chat/chat-search-results"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSearchChatMessagesQuery } from "@/hooks/use-chat-queries"
import { useIsMobile } from "@/hooks/use-mobile"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

function handleSearchInputKeyDown(options: {
  event: React.KeyboardEvent<HTMLInputElement>
  results: NormalizedChatMessage[]
  selectedIndex: number
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>
  onPick: (channelId: string, messageId: string) => void
}) {
  const { event, results, selectedIndex, setSelectedIndex, onPick } = options
  if (event.nativeEvent.isComposing || event.key === "Process" || results.length === 0) {
    return
  }
  if (event.key === "ArrowDown") {
    event.preventDefault()
    setSelectedIndex((i) => (i + 1) % results.length)
  } else if (event.key === "ArrowUp") {
    event.preventDefault()
    setSelectedIndex((i) => (i - 1 + results.length) % results.length)
  } else if (event.key === "Enter") {
    event.preventDefault()
    const target = results[selectedIndex]
    if (target) {
      onPick(target.channelId, target.id)
    }
  }
}

function SearchControls({
  inputRef,
  query,
  isFetching,
  showScopeTabs,
  effectiveScope,
  onQueryChange,
  onKeyDown,
  onScopeChange,
}: Readonly<{
  inputRef: React.RefObject<HTMLInputElement | null>
  query: string
  isFetching: boolean
  showScopeTabs: boolean
  effectiveScope: "all" | "current"
  onQueryChange: (value: string) => void
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void
  onScopeChange: (scope: "all" | "current") => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={chatExtraT("chatExtra.text.type_at_least_2_characters_to_search", {
            defaultValue: "Type at least 2 characters to search...",
          })}
          className="pr-8 pl-8"
        />
        {isFetching && (
          <Spinner className="pointer-events-none absolute top-2.5 right-2.5 size-4 text-muted-foreground" />
        )}
      </div>
      {showScopeTabs && (
        <Tabs
          value={effectiveScope}
          onValueChange={(v) => onScopeChange(v === "current" ? "current" : "all")}
        >
          <TabsList>
            <TabsTrigger value="all">
              {chatExtraT("chatExtra.text.all_conversations", {
                defaultValue: "All conversations",
              })}
            </TabsTrigger>
            <TabsTrigger value="current">
              {chatExtraT("chatExtra.text.current_conversation", {
                defaultValue: "Current conversation",
              })}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}
    </div>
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

export function ChatSearchDialog(props: Readonly<ChatSearchDialogProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const { open, onOpenChange, activeChannelId, conversations } = props
  const isMobile = useIsMobile()
  const [query, setQuery] = React.useState("")
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  const [scope, setScope] = React.useState<"all" | "current">("all")
  const [selectedIndex, setSelectedIndex] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const effectiveScope = activeChannelId ? scope : "all"

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setSelectedIndex(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  React.useEffect(() => {
    if (open && !isMobile) {
      window.requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [isMobile, open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("")
      setDebouncedQuery("")
      setSelectedIndex(0)
    }
    onOpenChange(nextOpen)
  }

  const searchQuery = useSearchChatMessagesQuery({
    query: debouncedQuery,
    channelId: effectiveScope === "current" ? activeChannelId : undefined,
    enabled: open,
  })
  const results = searchQuery.data ?? []
  const channelMap = React.useMemo(
    () => new Map(conversations.map((c) => [c.id, c.title])),
    [conversations]
  )
  const handlePick = (channelId: string, messageId: string) => {
    handleOpenChange(false)
    props.onSelectResult(channelId, messageId)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) =>
    handleSearchInputKeyDown({
      event,
      results,
      selectedIndex,
      setSelectedIndex,
      onPick: handlePick,
    })

  return (
    <ChatResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={chatExtraT("chatExtra.text.search_messages", { defaultValue: "Search Messages" })}
      description={chatExtraT("chatExtra.text.find_messages_across_conversations_you_belong_to", {
        defaultValue: "Find messages across conversations you belong to.",
      })}
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <SearchControls
        inputRef={inputRef}
        query={query}
        isFetching={searchQuery.isFetching && !searchQuery.isLoading}
        showScopeTabs={Boolean(activeChannelId)}
        effectiveScope={effectiveScope}
        onQueryChange={setQuery}
        onKeyDown={handleKeyDown}
        onScopeChange={setScope}
      />
      <ScrollArea className="h-64 rounded-lg border">
        <div className="flex flex-col gap-1.5 p-2.5">
          <SearchResultsBody
            trimmedQuery={query.trim()}
            isLoading={searchQuery.isLoading}
            isError={searchQuery.isError}
            results={results}
            selectedIndex={selectedIndex}
            channelMap={channelMap}
            getUserSummary={props.getUserSummary}
            onRetry={() => void searchQuery.refetch()}
            onPick={handlePick}
          />
        </div>
      </ScrollArea>
    </ChatResponsiveModal>
  )
}
