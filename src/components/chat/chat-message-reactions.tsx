import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { BubbleReactions } from "@/components/ui/bubble"
import type { GroupedChatReaction } from "@/lib/chat/chat-types"

type ToggleReactionFn = (messageId: string, emoji: string, alreadyReacted: boolean) => void

function ReactionPillButtons({
  messageId,
  reactions,
  onToggleReaction,
}: Readonly<{
  messageId: string
  reactions: GroupedChatReaction[]
  onToggleReaction: ToggleReactionFn
}>) {
  const { t } = useTranslation()
  return (
    <>
      {reactions.map((r) => (
        <button
          key={r.emoji}
          type="button"
          aria-pressed={r.reactedByMe}
          aria-label={t("chatExtra.text.reactionCount", { emoji: r.emoji, count: r.count })}
          onClick={() => onToggleReaction(messageId, r.emoji, r.reactedByMe)}
          className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            r.reactedByMe ? "bg-primary/15 font-semibold text-primary" : ""
          }`}
        >
          <span>{r.emoji}</span>
          <span>{r.count}</span>
        </button>
      ))}
    </>
  )
}

export function MessageReactionPills({
  messageId,
  isMe,
  reactions,
  onToggleReaction,
}: Readonly<{
  messageId: string
  isMe: boolean
  reactions: GroupedChatReaction[]
  onToggleReaction: ToggleReactionFn
}>) {
  if (reactions.length === 0) {
    return null
  }
  return (
    <BubbleReactions
      align={isMe ? "end" : "start"}
      className="max-w-full translate-y-[65%] flex-wrap"
    >
      <ReactionPillButtons
        messageId={messageId}
        reactions={reactions}
        onToggleReaction={onToggleReaction}
      />
    </BubbleReactions>
  )
}

export function StandaloneReactionPills({
  hasBody,
  messageId,
  reactions,
  onToggleReaction,
}: Readonly<{
  hasBody: boolean
  messageId: string
  reactions: GroupedChatReaction[]
  onToggleReaction: ToggleReactionFn
}>) {
  if (hasBody || reactions.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-full bg-muted px-1 py-0.5 ring-2 ring-card">
      <ReactionPillButtons
        messageId={messageId}
        reactions={reactions}
        onToggleReaction={onToggleReaction}
      />
    </div>
  )
}
