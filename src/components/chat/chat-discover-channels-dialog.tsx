import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SearchIcon } from "lucide-react"
import { DiscoverChannelsList } from "@/components/chat/chat-discover-channels-list"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useAddChatMembersMutation } from "@/hooks/use-chat-mutations"
import { useDiscoverChannelsQuery } from "@/hooks/use-chat-queries"
import { useIsMobile } from "@/hooks/use-mobile"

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
