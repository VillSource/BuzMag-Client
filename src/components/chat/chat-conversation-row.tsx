import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { HashIcon, LockIcon } from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function ConversationAvatarIcon({
  conversation,
}: Readonly<{
  conversation: ResolvedChatConversation
}>) {
  if (conversation.kind === "direct") {
    return <>{conversation.initials}</>
  }
  return conversation.isPrivate ? (
    <LockIcon className="size-3.5" />
  ) : (
    <HashIcon className="size-4" />
  )
}

export const ConversationRow = React.memo(function ConversationRow({
  conversation,
  isActive,
  isLoading = false,
  isTyping,
  onSelect,
}: {
  conversation: ResolvedChatConversation
  isActive: boolean
  isLoading?: boolean
  isTyping: boolean
  onSelect: (conversationId: string) => void
}) {
  const { t } = useTranslation()
  return (
    <Item
      variant={isActive ? "muted" : "default"}
      size="sm"
      className="flex-nowrap transition-colors duration-150"
      render={
        <button
          type="button"
          aria-busy={isLoading}
          onClick={() => onSelect(conversation.id)}
          className="w-full text-left hover:bg-accent/60"
        />
      }
    >
      <ItemMedia>
        <ChatPresenceAvatar initials={conversation.initials} online={conversation.online}>
          <ConversationAvatarIcon conversation={conversation} />
        </ChatPresenceAvatar>
      </ItemMedia>

      <ItemContent className="min-w-0">
        <ItemTitle className="w-full min-w-0 justify-between">
          <span className="min-w-0 flex-1 truncate">{conversation.title}</span>
          {conversation.isArchived && (
            <Badge variant="outline" className="shrink-0 text-[10px]">
              {t("chat.archived")}
            </Badge>
          )}
        </ItemTitle>
        <ItemDescription
          className={
            isTyping
              ? "line-clamp-1 break-words font-medium text-primary"
              : "line-clamp-1 break-words"
          }
        >
          {isTyping ? t("chat.typing") : conversation.lastMessagePreview}
        </ItemDescription>
      </ItemContent>

      <ItemActions className="shrink-0 flex-col items-end gap-1 self-start">
        {isLoading ? (
          <Spinner className="size-3.5 text-primary" aria-label={t("chat.loadingConversation")} />
        ) : (
          <span className="text-[11px] whitespace-nowrap text-muted-foreground">
            {conversation.lastMessageAt}
          </span>
        )}
        {conversation.unreadCount > 0 && (
          <Badge variant="default">{conversation.unreadCount}</Badge>
        )}
      </ItemActions>
    </Item>
  )
})
