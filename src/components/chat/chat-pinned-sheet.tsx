import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AlertCircleIcon, PinIcon, PinOffIcon, RefreshCwIcon } from "lucide-react"
import { ChatResponsivePanel } from "@/components/chat/chat-responsive-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useTogglePinMessageMutation } from "@/hooks/use-chat-mutations"
import { usePinnedMessagesQuery } from "@/hooks/use-chat-queries"
import { formatMessageDateTime } from "@/lib/chat/chat-formatters"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

function PinnedMessageCard({
  msg,
  author,
  isPending,
  isRowUnpinning,
  onJump,
  onUnpin,
}: Readonly<{
  msg: NormalizedChatMessage
  author: ChatUserSummary
  isPending: boolean
  isRowUnpinning: boolean
  onJump: () => void
  onUnpin: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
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
            ? chatExtraT("chatExtra.text.attachment", { name: msg.attachments[0].originalFileName })
            : chatExtraT("chatExtra.text.pinnedItem"))}
      </p>

      <div className="flex items-center justify-end gap-1.5">
        <Button variant="ghost" size="xs" onClick={onJump}>
          {chatExtraT("chatExtra.text.jump_to_message", { defaultValue: "Jump to message" })}
        </Button>
        <Button variant="outline" size="xs" disabled={isPending} onClick={onUnpin}>
          {isRowUnpinning ? <Spinner className="size-3.5" /> : <PinOffIcon className="size-3.5" />}
          {chatExtraT("chatExtra.text.unpin", { defaultValue: "Unpin" })}
        </Button>
      </div>
    </div>
  )
}

function PinnedMessagesBody({
  pinned,
  isLoading,
  isError,
  isUnpinPending,
  unpinningId,
  getUserSummary,
  onRetry,
  onJump,
  onUnpin,
}: Readonly<{
  pinned: NormalizedChatMessage[]
  isLoading: boolean
  isError: boolean
  isUnpinPending: boolean
  unpinningId: string | null
  getUserSummary: (userId: string) => ChatUserSummary
  onRetry: () => void
  onJump: (messageId: string) => void
  onUnpin: (messageId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
        <Spinner className="size-4" />
        <span>
          {chatExtraT("chatExtra.text.loading_pinned_messages", {
            defaultValue: "Loading pinned messages...",
          })}
        </span>
      </div>
    )
  }
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="size-4" />
        <AlertTitle>
          {chatExtraT("chatExtra.text.unable_to_load_pinned_messages", {
            defaultValue: "Unable to load pinned messages",
          })}
        </AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {chatExtraT("chatExtra.text.please_try_again", { defaultValue: "Please try again." })}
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
  if (pinned.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PinIcon />
          </EmptyMedia>
          <EmptyTitle>
            {chatExtraT("chatExtra.text.no_pinned_messages", {
              defaultValue: "No pinned messages",
            })}
          </EmptyTitle>
          <EmptyDescription>
            {chatExtraT(
              "chatExtra.text.pin_key_announcements_or_references_from_any_message_menu",
              { defaultValue: "Pin key announcements or references from any message menu." }
            )}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <>
      {pinned.map((msg) => (
        <PinnedMessageCard
          key={msg.id}
          msg={msg}
          author={getUserSummary(msg.authorUserId)}
          isPending={isUnpinPending}
          isRowUnpinning={unpinningId === msg.id}
          onJump={() => onJump(msg.id)}
          onUnpin={() => onUnpin(msg.id)}
        />
      ))}
    </>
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
}: Readonly<ChatPinnedSheetProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const pinnedQuery = usePinnedMessagesQuery(channelId, open)
  const { unpinMut } = useTogglePinMessageMutation(channelId)
  const [unpinningId, setUnpinningId] = React.useState<string | null>(null)
  const pinned = pinnedQuery.data ?? []

  return (
    <ChatResponsivePanel
      open={open}
      onOpenChange={onOpenChange}
      title={chatExtraT("chatExtra.text.pinned_messages_2", { defaultValue: "Pinned Messages" })}
      description={chatExtraT("chatExtra.text.important_messages_pinned_in_this_conversation", {
        defaultValue: "Important messages pinned in this conversation.",
      })}
    >
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 p-4">
          <PinnedMessagesBody
            pinned={pinned}
            isLoading={pinnedQuery.isLoading}
            isError={pinnedQuery.isError}
            isUnpinPending={unpinMut.isPending}
            unpinningId={unpinningId}
            getUserSummary={getUserSummary}
            onRetry={() => void pinnedQuery.refetch()}
            onJump={(id) => {
              onOpenChange(false)
              onJumpToMessage(id)
            }}
            onUnpin={(id) => {
              setUnpinningId(id)
              unpinMut.mutate({ path: { id } }, { onSettled: () => setUnpinningId(null) })
            }}
          />
        </div>
      </ScrollArea>
    </ChatResponsivePanel>
  )
}
