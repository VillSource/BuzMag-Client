import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CheckIcon, RefreshCwIcon, UserPlusIcon, XIcon } from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function SelectedRecipientsBar({
  selectedIds,
  users,
  onToggle,
}: Readonly<{
  selectedIds: string[]
  users: ChatUserSummary[]
  onToggle: (userId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (selectedIds.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {selectedIds.map((id) => {
        const found = users.find((u) => u.id === id)
        return (
          <Badge key={id} variant="secondary" className="gap-1 pr-1">
            <span className="max-w-36 truncate">{found?.name ?? id.slice(0, 12)}</span>
            <button
              type="button"
              onClick={() => onToggle(id)}
              className="rounded-full p-0.5 hover:bg-muted"
              aria-label={chatExtraT("chatExtra.text.remove_recipient", {
                defaultValue: "Remove recipient",
              })}
            >
              <XIcon className="size-3" />
            </button>
          </Badge>
        )
      })}
    </div>
  )
}

export function UserPickerScrollList({
  users,
  selectedIds,
  isLoading,
  isError,
  onRetry,
  onToggle,
}: Readonly<{
  users: ChatUserSummary[]
  selectedIds: string[]
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  onToggle: (userId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <ScrollArea className="h-52 rounded-lg border">
      <div className="flex flex-col gap-1 p-2">
        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
            <Spinner className="size-4" />
            <span>
              {chatExtraT("chatExtra.text.loading_people", { defaultValue: "Loading people..." })}
            </span>
          </div>
        )}
        {!isLoading && isError && users.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-xs text-muted-foreground">
            <span>
              {chatExtraT("chatExtra.text.unable_to_load_user_directory", {
                defaultValue: "Unable to load user directory.",
              })}
            </span>
            {onRetry && (
              <Button size="xs" variant="outline" onClick={onRetry}>
                <RefreshCwIcon className="size-3.5" />
                {chatExtraT("chatExtra.text.retry", { defaultValue: "Retry" })}
              </Button>
            )}
          </div>
        )}
        {!isLoading && !isError && users.length === 0 && (
          <p className="py-8 text-center text-xs text-muted-foreground">
            {chatExtraT(
              "chatExtra.text.no_directory_matches_found_you_can_also_add_a_user_id_below",
              { defaultValue: "No directory matches found. You can also add a User ID below." }
            )}
          </p>
        )}
        {!isLoading &&
          users.map((user) => {
            const isSelected = selectedIds.includes(user.id)
            return (
              <button
                key={user.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggle(user.id)}
                className="flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ChatPresenceAvatar
                    size="sm"
                    initials={user.initials}
                    avatarUrl={user.avatarUrl}
                    online={user.online}
                  />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{user.name}</span>
                    {user.email && (
                      <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                    )}
                  </div>
                </div>
                {isSelected && <CheckIcon className="size-4 shrink-0 text-primary" />}
              </button>
            )
          })}
      </div>
    </ScrollArea>
  )
}

export function ManualUserIdAdder({
  currentUserId,
  onAddId,
}: Readonly<{
  currentUserId: string
  onAddId: (id: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const [manualUserId, setManualUserId] = React.useState("")
  const [hint, setHint] = React.useState<string | null>(null)
  const submit = () => {
    const trimmed = manualUserId.trim()
    if (!trimmed) {
      return
    }
    if (!UUID_REGEX.test(trimmed)) {
      setHint("chatExtra.text.invalidUuid")
      return
    }
    if (trimmed === currentUserId) {
      setHint("chatExtra.text.cannotAddSelf")
      return
    }
    onAddId(trimmed)
    setManualUserId("")
    setHint(null)
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <Input
          value={manualUserId}
          onChange={(e) => {
            setManualUserId(e.target.value)
            if (hint) {
              setHint(null)
            }
          }}
          placeholder={chatExtraT("chatExtra.text.or_enter_user_id_uuid", {
            defaultValue: "Or enter User ID (UUID)...",
          })}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.key === "Process") {
              return
            }
            if (e.key === "Enter") {
              e.preventDefault()
              submit()
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!manualUserId.trim()}
          onClick={submit}
        >
          <UserPlusIcon className="size-4" />
          {chatExtraT("chatExtra.text.add_2", { defaultValue: "Add" })}
        </Button>
      </div>
      {hint && <p className="text-xs text-destructive">{chatExtraT(hint)}</p>}
    </div>
  )
}
