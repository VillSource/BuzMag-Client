import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function HeaderConversationAvatar({
  conversation,
}: Readonly<{
  conversation: ResolvedChatConversation
}>) {
  let avatarContent: React.ReactNode = <HashIcon className="size-4" />
  if (conversation.kind === "direct") {
    avatarContent = conversation.initials
  } else if (conversation.isPrivate) {
    avatarContent = <LockIcon className="size-3.5" />
  }

  return (
    <ChatPresenceAvatar initials={conversation.initials} online={conversation.online}>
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
}: Readonly<{
  conversation: ResolvedChatConversation
  isRestoring?: boolean
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex shrink-0 items-center gap-1">
      {conversation.isArchived && onRestoreChannel && (
        <Button variant="outline" size="xs" disabled={isRestoring} onClick={onRestoreChannel}>
          {isRestoring ? (
            <Spinner className="size-3.5" />
          ) : (
            <ArchiveRestoreIcon className="size-3.5" />
          )}
          <span>{chatExtraT("chatExtra.text.restore", { defaultValue: "Restore" })}</span>
        </Button>
      )}

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenSearch}
              aria-label={chatExtraT("chatExtra.text.search_in_conversation", {
                defaultValue: "Search in conversation",
              })}
            />
          }
        >
          <SearchIcon />
        </TooltipTrigger>
        <TooltipContent>
          {chatExtraT("chatExtra.text.search_messages_2", { defaultValue: "Search messages" })}
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenPinned}
              aria-label={chatExtraT("chatExtra.text.pinned_messages", {
                defaultValue: "Pinned messages",
              })}
            />
          }
        >
          <PinIcon />
        </TooltipTrigger>
        <TooltipContent>
          {chatExtraT("chatExtra.text.pinned_messages", { defaultValue: "Pinned messages" })}
        </TooltipContent>
      </Tooltip>

      <Button
        variant="secondary"
        size="xs"
        onClick={onOpenDetails}
        aria-label={chatExtraT("chatExtra.text.conversation_details_and_members", {
          defaultValue: "Conversation details and members",
        })}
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
  isLoading?: boolean
  loadingLabel?: string
  isRestoring?: boolean
  onBack?: () => void
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}

function HeaderSubtitle({
  typingLabel,
  isLoading,
  loadingLabel,
  subtitle,
}: Readonly<{
  typingLabel: string | null
  isLoading?: boolean
  loadingLabel?: string
  subtitle: string
}>) {
  const { t } = useChatExtraTranslation()
  if (typingLabel) {
    return <span className="truncate text-xs font-medium text-primary">{typingLabel}</span>
  }
  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 truncate text-xs text-muted-foreground">
        <Spinner className="size-3 shrink-0 text-primary" />
        <span className="truncate">{loadingLabel ?? t("chatUi.dynamic.syncingMessages")}</span>
      </span>
    )
  }
  return <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
}

export function ChatThreadHeader(props: Readonly<ChatThreadHeaderProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const { conversation, typingLabel, showBackButton, onBack } = props

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {showBackButton && onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label={chatExtraT("chatExtra.text.back_to_conversations", {
              defaultValue: "Back to conversations",
            })}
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
                {chatExtraT("chatExtra.text.archived", { defaultValue: "Archived" })}
              </Badge>
            )}
          </div>
          <HeaderSubtitle
            typingLabel={typingLabel}
            isLoading={props.isLoading}
            loadingLabel={props.loadingLabel}
            subtitle={conversation.subtitle}
          />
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
