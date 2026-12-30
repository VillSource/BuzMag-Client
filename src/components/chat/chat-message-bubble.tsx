import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChatMessageAttachments } from "@/components/chat/chat-message-attachments"
import {
  MessageReactionPills,
  StandaloneReactionPills,
} from "@/components/chat/chat-message-reactions"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type {
  GroupedChatReaction,
  NormalizedChatAttachment,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

interface BodyToken {
  offset: number
  text: string
  isMention: boolean
}

function tokenizeBodyMentions(body: string): BodyToken[] {
  const tokens: BodyToken[] = []
  let cursor = 0
  for (const part of body.split(/(@[\w.-]+)/g)) {
    if (part.length > 0) {
      tokens.push({
        offset: cursor,
        text: part,
        isMention: part.startsWith("@") && part.length > 1,
      })
      cursor += part.length
    }
  }
  return tokens
}

function MentionHighlightedBody({ body }: Readonly<{ body: string }>) {
  const tokens = React.useMemo(() => tokenizeBodyMentions(body), [body])
  return (
    <>
      {tokens.map((tok) =>
        tok.isMention ? (
          <span
            key={tok.offset}
            className="rounded bg-background/20 px-1 font-semibold underline decoration-dotted"
          >
            {tok.text}
          </span>
        ) : (
          <React.Fragment key={tok.offset}>{tok.text}</React.Fragment>
        )
      )}
    </>
  )
}

export function InlineMessageEditor({
  initialBody,
  isSaving = false,
  onSave,
  onCancel,
}: Readonly<{
  initialBody: string
  isSaving?: boolean
  onSave: (body: string) => void
  onCancel: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const [text, setText] = React.useState(initialBody)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  React.useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const el = textareaRef.current
      if (el) {
        el.focus()
        const len = el.value.length
        el.setSelectionRange(len, len)
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [])

  const handleSave = () => {
    const trimmed = text.trim()
    if (!trimmed || isSaving) {
      return
    }
    if (trimmed === initialBody.trim()) {
      onCancel()
      return
    }
    onSave(trimmed)
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-2 rounded-xl border bg-card p-2.5">
      <Textarea
        ref={textareaRef}
        value={text}
        disabled={isSaving}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.key === "Process") {
            return
          }
          if (e.key === "Escape") {
            e.preventDefault()
            onCancel()
          } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            handleSave()
          }
        }}
      />
      <div className="flex items-center justify-end gap-1.5">
        <Button size="xs" variant="ghost" disabled={isSaving} onClick={onCancel}>
          {chatExtraT("chatExtra.text.cancel", { defaultValue: "Cancel" })}
        </Button>
        <Button size="xs" disabled={!text.trim() || isSaving} onClick={handleSave}>
          {isSaving && <Spinner className="size-3" />}
          {chatExtraT("chatExtra.text.save", { defaultValue: "Save" })}
        </Button>
      </div>
    </div>
  )
}

function TextMessageBubble({
  message,
  isMe,
  reactions,
  onToggleReaction,
}: Readonly<{
  message: NormalizedChatMessage
  isMe: boolean
  reactions: GroupedChatReaction[]
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
}>) {
  if (!message.body) {
    return null
  }
  return (
    <Bubble
      align={isMe ? "end" : "start"}
      variant={isMe ? "default" : "muted"}
      className={reactions.length > 0 ? "mb-6" : undefined}
    >
      <BubbleContent className="whitespace-pre-wrap break-normal [overflow-wrap:anywhere]">
        <MentionHighlightedBody body={message.body} />
      </BubbleContent>
      <MessageReactionPills
        messageId={message.id}
        isMe={isMe}
        reactions={reactions}
        onToggleReaction={onToggleReaction}
      />
    </Bubble>
  )
}

export function ChatMessageBubbleStack(
  props: Readonly<{
    message: NormalizedChatMessage
    isMe: boolean
    isDeleted: boolean
    isEditing: boolean
    isSavingEdit?: boolean
    reactions: GroupedChatReaction[]
    replyQuoteSlot?: React.ReactNode
    actionsSlot?: React.ReactNode
    onCancelEdit: () => void
    onSaveEdit: (nextBody: string) => void
    onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
    onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
  }>
) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const { message, isMe, reactions } = props
  const align = isMe ? "end" : "start"
  const groupAlignClass = isMe
    ? "w-full self-stretch! items-end"
    : "w-full self-stretch! items-start"

  if (props.isDeleted) {
    return (
      <BubbleGroup className={groupAlignClass}>
        <Bubble align={align} variant="outline">
          <BubbleContent className="italic text-muted-foreground">
            {chatExtraT("chatExtra.text.this_message_was_deleted", {
              defaultValue: "This message was deleted.",
            })}
          </BubbleContent>
        </Bubble>
      </BubbleGroup>
    )
  }

  if (props.isEditing) {
    return (
      <BubbleGroup className={groupAlignClass}>
        <InlineMessageEditor
          initialBody={message.body ?? ""}
          isSaving={props.isSavingEdit}
          onCancel={props.onCancelEdit}
          onSave={props.onSaveEdit}
        />
      </BubbleGroup>
    )
  }

  const rowDir = isMe ? "flex-row-reverse" : "flex-row"
  const hasBody = Boolean(message.body)

  return (
    <BubbleGroup className={groupAlignClass}>
      {props.replyQuoteSlot}

      {hasBody ? (
        <>
          <div className={`flex w-full min-w-0 items-center gap-1.5 ${rowDir}`}>
            <TextMessageBubble
              message={message}
              isMe={isMe}
              reactions={reactions}
              onToggleReaction={props.onToggleReaction}
            />
            {props.actionsSlot}
          </div>

          <ChatMessageAttachments
            attachments={message.attachments}
            onPreviewAttachment={props.onPreviewAttachment}
          />
        </>
      ) : (
        <div className={`flex w-full min-w-0 items-center gap-1.5 ${rowDir}`}>
          <ChatMessageAttachments
            attachments={message.attachments}
            onPreviewAttachment={props.onPreviewAttachment}
          />
          {props.actionsSlot}
        </div>
      )}

      <StandaloneReactionPills
        hasBody={hasBody}
        messageId={message.id}
        reactions={reactions}
        onToggleReaction={props.onToggleReaction}
      />
    </BubbleGroup>
  )
}
