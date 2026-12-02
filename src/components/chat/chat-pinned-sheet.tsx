import * as React from "react"
import {
  AlertCircleIcon,
  PinIcon,
  PinOffIcon,
  RefreshCwIcon,
} from "lucide-react"
import { ChatResponsivePanel } from "@/components/chat/chat-responsive-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { formatMessageDateTime } from "@/lib/chat/chat-formatters"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

function PinnedMessageCard({
  msg,
  author,
  isPending,
  isRowUnpinning,
  onJump,
  onUnpin,
}: {
  msg: NormalizedChatMessage
  author: ChatUserSummary
  isPending: boolean
  isRowUnpinning: boolean
  onJump: () => void
  onUnpin: () => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3">
      <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate font-semibold">{author.name}</span>
        <span className="shrink-0 whitespace-nowrap text-muted-foreground">
          {formatMessageDateTime(msg.createdAtUtc)}
        </span>
      </div>

      <p className="line-clamp-4 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">
        {msg.body ||
          (msg.attachments[0]
            ? `Attachment: ${msg.attachments[0].originalFileName}`
            : "Pinned item")}
      </p>

      <div className="flex items-center justify-end gap-1.5">
        <Button variant="ghost" size="xs" onClick={onJump}>
          Jump to message
        </Button>
        <Button
          variant="outline"
          size="xs"
          disabled={isPending}
          onClick={onUnpin}
        >
          {isRowUnpinning ? (
            <Spinner className="size-3.5" />
          ) : (
            <PinOffIcon className="size-3.5" />
          )}
          Unpin
        </Button>
      </div>
    </div>
  )
}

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
  const [unpinningId, setUnpinningId] = React.useState<string | null>(null)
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
          ) : pinnedQuery.isError ? (
            <Alert variant="destructive">
              <AlertCircleIcon className="size-4" />
              <AlertTitle>Unable to load pinned messages</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-2">
                <span>Please try again.</span>
                <div>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => void pinnedQuery.refetch()}
                  >
                    <RefreshCwIcon className="size-3.5" />
                    Retry
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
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
            pinned.map((msg) => (
              <PinnedMessageCard
                key={msg.id}
                msg={msg}
                author={getUserSummary(msg.authorUserId)}
                isPending={unpinMut.isPending}
                isRowUnpinning={unpinningId === msg.id}
                onJump={() => {
                  onOpenChange(false)
                  onJumpToMessage(msg.id)
                }}
                onUnpin={() => {
                  setUnpinningId(msg.id)
                  unpinMut.mutate(
                    { path: { id: msg.id } },
                    { onSettled: () => setUnpinningId(null) }
                  )
                }}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </ChatResponsivePanel>
  )
}
