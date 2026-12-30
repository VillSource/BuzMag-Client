import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { resolveMentionHandle } from "@/lib/chat/chat-mentions"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

export function ChatMentionSuggestionsMenu({
  open,
  query,
  users,
  selectedIndex,
  onHoverIndex,
  onSelectUser,
}: Readonly<{
  open: boolean
  query: string
  users: ChatUserSummary[]
  selectedIndex: number
  onHoverIndex: (index: number) => void
  onSelectUser: (user: ChatUserSummary) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const activeOptionRef = React.useRef<HTMLButtonElement | null>(null)

  React.useEffect(() => {
    if (open && selectedIndex >= 0) {
      activeOptionRef.current?.scrollIntoView({ block: "nearest" })
    }
  }, [open, selectedIndex])

  if (!open) {
    return null
  }

  return (
    <div
      role="listbox"
      aria-label={chatExtraT("chatExtra.text.mention_channel_member", {
        defaultValue: "Mention channel member",
      })}
      className="absolute inset-x-0 bottom-full z-30 mb-1.5 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-md"
    >
      <div className="border-b px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
        {chatExtraT("chatExtra.text.channel_members", { defaultValue: "Channel members" })}
      </div>

      {users.length === 0 ? (
        <div className="px-3 py-2.5 text-xs text-muted-foreground">
          No channel members match &ldquo;@{query}&rdquo;
        </div>
      ) : (
        <div className="max-h-52 overflow-y-auto p-1">
          {users.slice(0, 20).map((user, idx) => {
            const isSelected = idx === selectedIndex
            return (
              <button
                key={user.id}
                ref={isSelected ? activeOptionRef : undefined}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => onHoverIndex(idx)}
                onClick={() => onSelectUser(user)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                  isSelected ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"
                }`}
              >
                <ChatPresenceAvatar
                  initials={user.initials}
                  avatarUrl={user.avatarUrl}
                  online={user.online}
                  size="sm"
                />
                <span className="min-w-0 flex-1 truncate font-medium">{user.name}</span>
                <span className="shrink-0 truncate text-muted-foreground">
                  @{resolveMentionHandle(user)}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
