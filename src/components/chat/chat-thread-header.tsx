import {
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  HashIcon,
  InfoIcon,
  LockIcon,
  PinIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function HeaderConversationAvatar({
  conversation,
}: {
  conversation: ResolvedChatConversation
}) {
  let avatarContent: React.ReactNode = <HashIcon className="size-4" />
  if (conversation.kind === "direct") {
    avatarContent = conversation.initials
  } else if (conversation.isPrivate) {
    avatarContent = <LockIcon className="size-3.5" />
  }

  return (
    <ChatPresenceAvatar
      initials={conversation.initials}
      online={conversation.online}
    >
      {avatarContent}
    </ChatPresenceAvatar>
  )
}

function HeaderActionsCluster({
  conversation,
  isRestoring,
  onOpenPinned,
  onOpenSearch,
  onOpenDetails,
  onRestoreChannel,
}: {
  conversation: ResolvedChatConversation
  isRestoring?: boolean
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      {conversation.isArchived && onRestoreChannel && (
        <Button
          variant="outline"
          size="xs"
          disabled={isRestoring}
          onClick={onRestoreChannel}
        >
          {isRestoring ? (
            <Spinner className="size-3.5" />
          ) : (
            <ArchiveRestoreIcon className="size-3.5" />
          )}
          <span>Restore</span>
        </Button>
      )}

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenSearch}
              aria-label="Search in conversation"
            />
          }
        >
          <SearchIcon />
        </TooltipTrigger>
        <TooltipContent>Search messages</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenPinned}
              aria-label="Pinned messages"
            />
          }
        >
          <PinIcon />
        </TooltipTrigger>
        <TooltipContent>Pinned messages</TooltipContent>
      </Tooltip>

      <Button
        variant="secondary"
        size="xs"
        onClick={onOpenDetails}
        aria-label="Conversation details and members"
      >
        {conversation.memberCount > 0 ? (
          <>
            <UsersIcon />
            <span>{conversation.memberCount}</span>
          </>
        ) : (
          <InfoIcon />
        )}
      </Button>
    </div>
  )
}

export interface ChatThreadHeaderProps {
  conversation: ResolvedChatConversation
  typingLabel: string | null
  showBackButton: boolean
  isRestoring?: boolean
  onBack?: () => void
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}

export function ChatThreadHeader(props: ChatThreadHeaderProps) {
  const { conversation, typingLabel, showBackButton, onBack } = props

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {showBackButton && onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to conversations"
          >
            <ArrowLeftIcon />
          </Button>
        )}

        <HeaderConversationAvatar conversation={conversation} />

        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold leading-tight">
              {conversation.title}
            </span>
            {conversation.isArchived && (
              <Badge variant="outline" className="text-[10px]">
                Archived
              </Badge>
            )}
          </div>
          <span
            className={
              typingLabel
                ? "truncate text-xs font-medium text-primary"
                : "truncate text-xs text-muted-foreground"
            }
          >
            {typingLabel ?? conversation.subtitle}
          </span>
        </div>
      </div>

      <HeaderActionsCluster
        conversation={conversation}
        isRestoring={props.isRestoring}
        onOpenPinned={props.onOpenPinned}
        onOpenSearch={props.onOpenSearch}
        onOpenDetails={props.onOpenDetails}
        onRestoreChannel={props.onRestoreChannel}
      />
    </header>
  )
}
