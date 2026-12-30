import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { UserPlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAddChatMembersMutation } from "@/hooks/use-chat-mutations"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function InviteSuggestionsList({
  users,
  trimmedQuery,
  isPending,
  onInvite,
}: Readonly<{
  users: ChatUserSummary[]
  trimmedQuery: string
  isPending: boolean
  onInvite: (userId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (users.length > 0) {
    return (
      <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-1.5">
        {users.map((u) => (
          <button
            key={u.id}
            type="button"
            disabled={isPending}
            onClick={() => onInvite(u.id)}
            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent disabled:opacity-50"
          >
            <span className="min-w-0 truncate font-medium">{u.name}</span>
            <span className="shrink-0 whitespace-nowrap text-primary">
              {chatExtraT("chatExtra.text.add", { defaultValue: "+ Add" })}
            </span>
          </button>
        ))}
      </div>
    )
  }
  if (trimmedQuery.length > 0 && !UUID_REGEX.test(trimmedQuery)) {
    return (
      <p className="text-xs text-muted-foreground">
        {chatExtraT(
          "chatExtra.text.no_matching_users_found_paste_a_valid_uuid_to_invite_directly",
          { defaultValue: "No matching users found. Paste a valid UUID to invite directly." }
        )}
      </p>
    )
  }
  return null
}

export function ChannelMemberInviteBox({
  channelId,
  memberIds,
  allUsers,
}: Readonly<{
  channelId: string
  memberIds: ReadonlySet<string>
  allUsers: ChatUserSummary[]
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const [inviteQuery, setInviteQuery] = React.useState("")
  const addMutation = useAddChatMembersMutation(() => setInviteQuery(""), {
    successTitle: chatExtraT("chatExtra.text.member_added"),
  })

  const invitableUsers = React.useMemo(() => {
    const q = inviteQuery.trim().toLowerCase()
    if (!q) {
      return []
    }
    return allUsers
      .filter((u) => !memberIds.has(u.id))
      .filter(
        (u) => u.name.toLowerCase().includes(q) || (u.email?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 6)
  }, [allUsers, inviteQuery, memberIds])

  const trimmedQuery = inviteQuery.trim()
  let directInviteTargetId: string | null = null
  if (UUID_REGEX.test(trimmedQuery)) {
    directInviteTargetId = trimmedQuery
  } else if (invitableUsers.length === 1) {
    directInviteTargetId = invitableUsers[0].id
  }

  const handleInviteUserId = (userId: string) => {
    const trimmed = userId.trim()
    if (!trimmed || addMutation.isPending) {
      return
    }
    addMutation.mutate({
      path: { id: channelId },
      body: { userIds: [trimmed] },
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <Input
          value={inviteQuery}
          onChange={(e) => setInviteQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.key === "Process") {
              return
            }
            if (e.key === "Enter" && directInviteTargetId) {
              e.preventDefault()
              handleInviteUserId(directInviteTargetId)
            }
          }}
          placeholder={chatExtraT("chatExtra.text.search_name_or_paste_user_id_uuid", {
            defaultValue: "Search name or paste User ID (UUID)...",
          })}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!directInviteTargetId || addMutation.isPending}
          onClick={() => {
            if (directInviteTargetId) {
              handleInviteUserId(directInviteTargetId)
            }
          }}
        >
          {addMutation.isPending ? (
            <Spinner className="size-3.5" />
          ) : (
            <UserPlusIcon className="size-3.5" />
          )}
          {chatExtraT("chatExtra.text.invite", { defaultValue: "Invite" })}
        </Button>
      </div>

      <InviteSuggestionsList
        users={invitableUsers}
        trimmedQuery={trimmedQuery}
        isPending={addMutation.isPending}
        onInvite={handleInviteUserId}
      />
    </div>
  )
}
