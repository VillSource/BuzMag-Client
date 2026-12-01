import * as React from "react"
import { ChatMessageAttachments } from "@/components/chat/chat-message-attachments"
import {
  MessageReactionPills,
  StandaloneReactionPills,
} from "@/components/chat/chat-message-reactions"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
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

function MentionHighlightedBody({ body }: { body: string }) {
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
  onSave,
  onCancel,
}: {
  initialBody: string
  onSave: (body: string) => void
  onCancel: () => void
}) {
  const [text, setText] = React.useState(initialBody)

  return (
    <div className="flex w-full max-w-lg flex-col gap-2 rounded-xl border bg-card p-2.5">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            onCancel()
          } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            if (text.trim()) {
              onSave(text.trim())
            }
          }
        }}
      />
      <div className="flex items-center justify-end gap-1.5">
        <Button size="xs" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          size="xs"
          disabled={!text.trim()}
          onClick={() => onSave(text.trim())}
        >
          Save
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
}: {
  message: NormalizedChatMessage
  isMe: boolean
  reactions: GroupedChatReaction[]
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
}) {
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

export function ChatMessageBubbleStack(props: {
  message: NormalizedChatMessage
  isMe: boolean
  isDeleted: boolean
  isEditing: boolean
  reactions: GroupedChatReaction[]
  replyQuoteSlot?: React.ReactNode
  actionsSlot?: React.ReactNode
  onCancelEdit: () => void
  onSaveEdit: (nextBody: string) => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}) {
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
            This message was deleted.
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
          onCancel={props.onCancelEdit}
          onSave={props.onSaveEdit}
        />
      </BubbleGroup>
    )
  }

  const rowDir = isMe ? "flex-row-reverse" : "flex-row"

  return (
    <BubbleGroup className={groupAlignClass}>
      {props.replyQuoteSlot}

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

      <StandaloneReactionPills
        hasBody={Boolean(message.body)}
        messageId={message.id}
        reactions={reactions}
        onToggleReaction={props.onToggleReaction}
      />
    </BubbleGroup>
  )
}
