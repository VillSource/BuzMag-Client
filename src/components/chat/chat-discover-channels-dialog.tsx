import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  AlertCircleIcon,
  CompassIcon,
  HashIcon,
  RefreshCwIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useAddChatMembersMutation } from "@/hooks/use-chat-mutations"
import { useDiscoverChannelsQuery } from "@/hooks/use-chat-queries"
import { useIsMobile } from "@/hooks/use-mobile"

import type { NormalizedChatChannel } from "@/lib/chat/chat-types"

function DiscoverChannelRow({
  ch,
  canJoin,
  isJoining,
  isRowJoining,
  onJoin,
}: Readonly<{
  ch: NormalizedChatChannel
  canJoin: boolean
  isJoining: boolean
  isRowJoining: boolean
  onJoin: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <HashIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate text-sm font-medium">
            {ch.name || chatExtraT("chatUi.dynamic.untitled")}
          </span>
          {ch.memberCount > 0 && (
            <Badge variant="outline" className="shrink-0 gap-1 text-[10px]">
              <UsersIcon className="size-3" />
              {ch.memberCount}
            </Badge>
          )}
        </div>
        {ch.description && (
          <p className="line-clamp-1 text-xs text-muted-foreground">{ch.description}</p>
        )}
      </div>
      <Button size="xs" className="shrink-0" disabled={!canJoin || isJoining} onClick={onJoin}>
        {isRowJoining && <Spinner className="size-3" />}
        {chatExtraT("chatExtra.text.join", { defaultValue: "Join" })}
      </Button>
    </div>
  )
}

function DiscoverChannelsList({
  channels,
  isLoading,
  isError,
  hasSearch,
  canJoin,
  isJoining,
  joiningId,
  onRetry,
  onJoin,
}: Readonly<{
  channels: NormalizedChatChannel[]
  isLoading: boolean
  isError: boolean
  hasSearch: boolean
  canJoin: boolean
  isJoining: boolean
  joiningId: string | null
  onRetry: () => void
  onJoin: (channelId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
        <Spinner className="size-4" />
        <span>
          {chatExtraT("chatExtra.text.loading_channels", { defaultValue: "Loading channels..." })}
        </span>
      </div>
    )
  }
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="size-4" />
        <AlertTitle>
          {chatExtraT("chatExtra.text.unable_to_load_channels", {
            defaultValue: "Unable to load channels",
          })}
        </AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {chatExtraT("chatExtra.text.could_not_fetch_public_channels_right_now", {
              defaultValue: "Could not fetch public channels right now.",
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
  if (channels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
        <CompassIcon className="size-8 opacity-50" />
        <p className="text-sm font-medium text-foreground">
          {chatExtraT(
            hasSearch ? "chatExtra.text.noMatchingChannels" : "chatExtra.text.noNewChannels"
          )}
        </p>
        <p className="text-xs">
          {chatExtraT(hasSearch ? "chatExtra.text.searchAgain" : "chatExtra.text.alreadyJoined")}
        </p>
      </div>
    )
  }

  return (
    <>
      {channels.map((ch) => (
        <DiscoverChannelRow
          key={ch.id}
          ch={ch}
          canJoin={canJoin}
          isJoining={isJoining}
          isRowJoining={joiningId === ch.id}
          onJoin={() => onJoin(ch.id)}
        />
      ))}
    </>
  )
}

export interface ChatDiscoverChannelsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentUserId: string
  onJoinedChannel: (channelId: string) => void
}

export function ChatDiscoverChannelsDialog({
  open,
  onOpenChange,
  currentUserId,
  onJoinedChannel,
}: Readonly<ChatDiscoverChannelsDialogProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const isMobile = useIsMobile()
  const [search, setSearch] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [joiningId, setJoiningId] = React.useState<string | null>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  React.useEffect(() => {
    if (open && !isMobile) {
      window.requestAnimationFrame(() => searchInputRef.current?.focus())
    }
  }, [isMobile, open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSearch("")
      setDebouncedSearch("")
    }
    onOpenChange(nextOpen)
  }

  const discoverQuery = useDiscoverChannelsQuery(debouncedSearch, open)

  const joinMutation = useAddChatMembersMutation(
    (channelId) => {
      handleOpenChange(false)
      onJoinedChannel(channelId)
    },
    {
      errorTitle: chatExtraT("chatExtra.text.joinFailed"),
      successTitle: chatExtraT("chatExtra.text.joined"),
    }
  )

  const channels = discoverQuery.data ?? []

  const handleJoin = (channelId: string) => {
    if (!currentUserId || joinMutation.isPending) {
      return
    }
    setJoiningId(channelId)
    joinMutation.mutate(
      {
        path: { id: channelId },
        body: { userIds: [currentUserId] },
      },
      { onSettled: () => setJoiningId(null) }
    )
  }

  return (
    <ChatResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={chatExtraT("chatExtra.text.browse_public_channels", {
        defaultValue: "Browse Public Channels",
      })}
      description={chatExtraT(
        "chatExtra.text.discover_and_join_open_channels_across_your_workspace",
        { defaultValue: "Discover and join open channels across your workspace." }
      )}
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={chatExtraT("chatExtra.text.filter_public_channels", {
            defaultValue: "Filter public channels...",
          })}
          className="pr-8 pl-8"
        />
        {discoverQuery.isFetching && !discoverQuery.isLoading && (
          <Spinner className="pointer-events-none absolute top-2.5 right-2.5 size-4 text-muted-foreground" />
        )}
      </div>

      <ScrollArea className="h-64 rounded-lg border">
        <div className="flex flex-col gap-2 p-3">
          <DiscoverChannelsList
            channels={channels}
            isLoading={discoverQuery.isLoading}
            isError={discoverQuery.isError}
            hasSearch={Boolean(debouncedSearch.trim())}
            canJoin={Boolean(currentUserId)}
            isJoining={joinMutation.isPending}
            joiningId={joiningId}
            onRetry={() => void discoverQuery.refetch()}
            onJoin={handleJoin}
          />
        </div>
      </ScrollArea>
    </ChatResponsiveModal>
  )
}
