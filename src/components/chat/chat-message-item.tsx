import { FileTextIcon } from "lucide-react"
import type { ChatAttachmentItem, ChatMessageItem } from "@/adapters/types"
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@/components/ui/bubble"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message"
import { MessageScrollerItem } from "@/components/ui/message-scroller"

function ChatMessageAttachments({
  attachments,
}: {
  attachments?: ChatAttachmentItem[]
}) {
  if (!attachments || attachments.length === 0) {
    return null
  }

  return (
    <AttachmentGroup className="flex-wrap overflow-visible">
      {attachments.map((att) => (
        <Attachment key={att.id} size="sm">
          <AttachmentMedia>
            <FileTextIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{att.title}</AttachmentTitle>
            <AttachmentDescription>{att.description}</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
      ))}
    </AttachmentGroup>
  )
}

function ChatMessageBubble({
  message,
  align,
}: {
  message: ChatMessageItem
  align: "start" | "end"
}) {
  if (!message.text) {
    return null
  }

  const reactions = message.reactions ?? []
  const hasReactions = reactions.length > 0

  return (
    <Bubble
      align={align}
      variant={message.isMe ? "default" : "muted"}
      className={hasReactions ? "mb-3" : undefined}
    >
      <BubbleContent>{message.text}</BubbleContent>
      {hasReactions && (
        <BubbleReactions align={message.isMe ? "start" : "end"}>
          {reactions.map((reaction) => (
            <span
              key={reaction.emoji}
              className="inline-flex items-center gap-1 px-1 text-xs"
            >
              <span>{reaction.emoji}</span>
              <span>{reaction.count}</span>
            </span>
          ))}
        </BubbleReactions>
      )}
    </Bubble>
  )
}

export function ChatThreadMessageItem({
  message,
  scrollAnchor,
}: {
  message: ChatMessageItem
  scrollAnchor: boolean
}) {
  const align = message.isMe ? "end" : "start"

  return (
    <MessageScrollerItem scrollAnchor={scrollAnchor}>
      <Message align={align}>
        <MessageAvatar>
          <Avatar size="default">
            <AvatarFallback>{message.senderInitials}</AvatarFallback>
          </Avatar>
        </MessageAvatar>

        <MessageContent>
          <MessageHeader className="gap-2">
            <span>{message.senderName}</span>
            <span>·</span>
            <span>{message.timestamp}</span>
          </MessageHeader>

          <BubbleGroup>
            <ChatMessageBubble message={message} align={align} />
            <ChatMessageAttachments attachments={message.attachments} />
          </BubbleGroup>

          {message.isMe && message.status && (
            <MessageFooter>{message.status}</MessageFooter>
          )}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  )
}
