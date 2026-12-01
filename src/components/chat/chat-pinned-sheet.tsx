import { PinIcon, PinOffIcon } from "lucide-react"
import { ChatResponsivePanel } from "@/components/chat/chat-responsive-panel"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useTogglePinMessageMutation } from "@/hooks/use-chat-mutations"
import { usePinnedMessagesQuery } from "@/hooks/use-chat-queries"
import {
  formatChannelActivityTime,
  formatMessageTimestamp,
} from "@/lib/chat/chat-formatters"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

export interface ChatPinnedSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  channelId: string | undefined
  getUserSummary: (userId: string) => ChatUserSummary
  onJumpToMessage: (messageId: string) => void
}

export function ChatPinnedSheet({
  open,
  onOpenChange,
  channelId,
  getUserSummary,
  onJumpToMessage,
}: ChatPinnedSheetProps) {
  const pinnedQuery = usePinnedMessagesQuery(channelId, open)
  const { unpinMut } = useTogglePinMessageMutation(channelId)
  const pinned = pinnedQuery.data ?? []

  return (
    <ChatResponsivePanel
      open={open}
      onOpenChange={onOpenChange}
      title="Pinned Messages"
      description="Important messages pinned in this conversation."
    >
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 p-4">
          {pinnedQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
              <Spinner className="size-4" />
              <span>Loading pinned messages...</span>
            </div>
          ) : pinned.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PinIcon />
                </EmptyMedia>
                <EmptyTitle>No pinned messages</EmptyTitle>
                <EmptyDescription>
                  Pin key announcements or references from any message menu.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            pinned.map((msg) => {
              const author = getUserSummary(msg.authorUserId)
              return (
                <div
                  key={msg.id}
                  className="flex flex-col gap-2 rounded-xl border bg-card p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold">{author.name}</span>
                    <span className="text-muted-foreground">
                      {formatChannelActivityTime(msg.createdAtUtc)}{" "}
                      {formatMessageTimestamp(msg.createdAtUtc)}
                    </span>
                  </div>

                  <p className="line-clamp-4 whitespace-pre-wrap text-sm">
                    {msg.body ||
                      (msg.attachments[0]
                        ? `Attachment: ${msg.attachments[0].originalFileName}`
                        : "Pinned item")}
                  </p>

                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        onOpenChange(false)
                        onJumpToMessage(msg.id)
                      }}
                    >
                      Jump to message
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={unpinMut.isPending}
                      onClick={() => unpinMut.mutate({ path: { id: msg.id } })}
                    >
                      <PinOffIcon className="size-3.5" />
                      Unpin
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </ScrollArea>
    </ChatResponsivePanel>
  )
}
