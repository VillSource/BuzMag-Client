import * as React from "react"
import { CompassIcon, HashIcon, SearchIcon, UsersIcon } from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useAddChatMembersMutation } from "@/hooks/use-chat-mutations"
import { useDiscoverChannelsQuery } from "@/hooks/use-chat-queries"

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
}: ChatDiscoverChannelsDialogProps) {
  const [search, setSearch] = React.useState("")
  const discoverQuery = useDiscoverChannelsQuery(search, open)

  const joinMutation = useAddChatMembersMutation((channelId) => {
    onOpenChange(false)
    onJoinedChannel(channelId)
  })

  const channels = discoverQuery.data ?? []

  const handleJoin = (channelId: string) => {
    if (!currentUserId) {
      onOpenChange(false)
      onJoinedChannel(channelId)
      return
    }
    joinMutation.mutate({
      path: { id: channelId },
      body: { userIds: [currentUserId] },
    })
  }

  return (
    <ChatResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Browse Public Channels"
      description="Discover and join open channels across your workspace."
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter public channels..."
          className="pl-8"
        />
      </div>

      <ScrollArea className="h-64 rounded-lg border">
        <div className="flex flex-col gap-2 p-3">
          {discoverQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
              <Spinner className="size-4" />
              <span>Loading channels...</span>
            </div>
          ) : channels.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
              <CompassIcon className="size-8 opacity-50" />
              <p className="text-sm font-medium text-foreground">
                No new public channels
              </p>
              <p className="text-xs">
                You have already joined all matching public channels.
              </p>
            </div>
          ) : (
            channels.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <HashIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">
                      {ch.name || "Untitled"}
                    </span>
                    {ch.memberCount > 0 && (
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <UsersIcon className="size-3" />
                        {ch.memberCount}
                      </Badge>
                    )}
                  </div>
                  {ch.description && (
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {ch.description}
                    </p>
                  )}
                </div>

                <Button
                  size="xs"
                  disabled={joinMutation.isPending}
                  onClick={() => handleJoin(ch.id)}
                >
                  Join
                </Button>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </ChatResponsiveModal>
  )
}
