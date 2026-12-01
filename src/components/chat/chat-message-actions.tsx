import * as React from "react"
import {
  MessageSquareReplyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SmilePlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  type NormalizedChatMessage,
  QUICK_REACTION_EMOJIS,
} from "@/lib/chat/chat-types"

function QuickEmojiPopover({ onPick }: { onPick: (emoji: string) => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-xs" aria-label="Add reaction" />
        }
      >
        <SmilePlusIcon className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-1.5" align="center">
        <div className="flex items-center gap-1">
          {QUICK_REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onPick(emoji)
                setOpen(false)
              }}
              className="rounded-md px-1.5 py-1 text-base transition-transform hover:scale-110 hover:bg-accent"
            >
              {emoji}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export interface ChatMessageActionsProps {
  message: NormalizedChatMessage
  isMe: boolean
  canModerate: boolean
  allowReply?: boolean
  onReact: (emoji: string) => void
  onReply?: () => void
  onEdit: () => void
  onDelete: () => void
  onTogglePin: () => void
}

export function ChatMessageActions({
  message,
  isMe,
  canModerate,
  allowReply = true,
  onReact,
  onReply,
  onEdit,
  onDelete,
  onTogglePin,
}: ChatMessageActionsProps) {
  const canDelete = isMe || canModerate

  return (
    <div className="hidden shrink-0 items-center gap-0.5 rounded-lg border bg-background/95 p-0.5 opacity-0 shadow-xs transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 md:flex">
      <QuickEmojiPopover onPick={onReact} />

      {allowReply && onReply && (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onReply}
          aria-label="Reply in thread"
        >
          <MessageSquareReplyIcon className="size-3.5" />
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Message actions"
            />
          }
        >
          <MoreHorizontalIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align={isMe ? "end" : "start"}>
          <DropdownMenuItem onClick={onTogglePin}>
            {message.isPinned ? <PinOffIcon /> : <PinIcon />}
            <span>{message.isPinned ? "Unpin message" : "Pin message"}</span>
          </DropdownMenuItem>

          {isMe && (
            <DropdownMenuItem onClick={onEdit}>
              <PencilIcon />
              <span>Edit message</span>
            </DropdownMenuItem>
          )}

          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2Icon />
                <span>Delete message</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
