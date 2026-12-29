import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { ReplyIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

function formatReplySnippet(message: NormalizedChatMessage | undefined): string {
  if (!message) {
    return "Click to load and jump to message"
  }
  if (message.deletedAtUtc) {
    return "This message was deleted."
  }
  if (message.body && message.body.trim().length > 0) {
    return message.body.trim()
  }
  if (message.attachments.length > 0) {
    return `Attachment: ${message.attachments[0].originalFileName}`
  }
  return "Original message"
}

export function ChatMessageReplyQuote({
  parentMessageId,
  parentMessage,
  parentAuthorName,
  isMe,
  onJumpToParent,
}: Readonly<{
  parentMessageId: string
  parentMessage?: NormalizedChatMessage
  parentAuthorName: string
  isMe: boolean
  onJumpToParent: (messageId: string) => void
}>) {
  const alignClass = isMe ? "self-end" : "self-start"

  return (
    <button
      type="button"
      onClick={() => onJumpToParent(parentMessageId)}
      className={`group/quote flex max-w-[80%] min-w-0 cursor-pointer items-start gap-2 rounded-lg border border-border/70 border-l-2 border-l-primary bg-muted/60 px-2.5 py-1.5 text-left transition-colors hover:bg-accent/70 ${alignClass}`}
      aria-label={`Jump to replied message from ${parentAuthorName}`}
    >
      <ReplyIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[11px] font-semibold text-foreground">
          {parentAuthorName}
        </span>
        <span className="line-clamp-1 text-xs text-muted-foreground">
          {formatReplySnippet(parentMessage)}
        </span>
      </div>
    </button>
  )
}

export function ChatComposerReplyBanner({
  message,
  authorName,
  onCancel,
}: Readonly<{
  message: NormalizedChatMessage
  authorName: string
  onCancel: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-l-2 border-l-primary bg-muted/50 px-3 py-2">
      <div className="flex min-w-0 items-start gap-2">
        <ReplyIcon className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-semibold text-foreground">
            {chatExtraT("chatExtra.text.replying_to", { defaultValue: "Replying to" })} {authorName}
          </span>
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {formatReplySnippet(message)}
          </span>
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={onCancel}
        aria-label={chatExtraT("chatExtra.text.cancel_reply", { defaultValue: "Cancel reply" })}
      >
        <XIcon />
      </Button>
    </div>
  )
}
