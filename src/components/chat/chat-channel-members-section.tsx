import * as React from "react"
import { UserMinusIcon, UserPlusIcon } from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  useAddChatMembersMutation,
  useRemoveChatMemberMutation,
} from "@/hooks/use-chat-mutations"
import type {
  ChatUserSummary,
  NormalizedChannelMember,
} from "@/lib/chat/chat-types"

function ChannelMemberRow({
  member,
  user,
  isSelf,
  showRemove,
  isRemoving,
  onRemove,
}: {
  member: NormalizedChannelMember
  user: ChatUserSummary
  isSelf: boolean
  showRemove: boolean
  isRemoving: boolean
  onRemove: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <ChatPresenceAvatar
          size="sm"
          initials={user.initials}
          avatarUrl={user.avatarUrl}
          online={user.online}
        />
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium">
              {user.name}
              {isSelf ? " (You)" : ""}
            </span>
            {member.role === "admin" && (
              <Badge variant="secondary" className="text-[10px]">
                Admin
              </Badge>
            )}
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {user.online ? "Online" : user.email || "Offline"}
          </span>
        </div>
      </div>

      {showRemove && (
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={isRemoving}
          onClick={onRemove}
          aria-label={`Remove ${user.name}`}
        >
          <UserMinusIcon className="size-3.5 text-destructive" />
        </Button>
      )}
    </div>
  )
}

function ChannelMemberInviteBox({
  channelId,
  memberIds,
  allUsers,
}: {
  channelId: string
  memberIds: ReadonlySet<string>
  allUsers: ChatUserSummary[]
}) {
  const [inviteQuery, setInviteQuery] = React.useState("")
  const addMutation = useAddChatMembersMutation(() => {
    setInviteQuery("")
  })

  const invitableUsers = React.useMemo(() => {
    const q = inviteQuery.trim().toLowerCase()
    if (!q) {
      return []
    }
    return allUsers
      .filter((u) => !memberIds.has(u.id))
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          (u.email?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 6)
  }, [allUsers, inviteQuery, memberIds])

  const handleInviteUserId = (userId: string) => {
    const trimmed = userId.trim()
    if (trimmed) {
      addMutation.mutate({
        path: { id: channelId },
        body: { userIds: [trimmed] },
      })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <Input
          value={inviteQuery}
          onChange={(e) => setInviteQuery(e.target.value)}
          placeholder="Search name or paste User ID to invite..."
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!inviteQuery.trim() || addMutation.isPending}
          onClick={() => handleInviteUserId(inviteQuery)}
        >
          {addMutation.isPending ? (
            <Spinner className="size-3.5" />
          ) : (
            <UserPlusIcon className="size-3.5" />
          )}
          Invite
        </Button>
      </div>

      {invitableUsers.length > 0 && (
        <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-1.5">
          {invitableUsers.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => handleInviteUserId(u.id)}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent"
            >
              <span className="truncate font-medium">{u.name}</span>
              <span className="text-primary">+ Add</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export interface ChatChannelMembersSectionProps {
  channelId: string
  members: NormalizedChannelMember[]
  allUsers: ChatUserSummary[]
  currentUserId: string
  canManageMembers: boolean
  isDirect: boolean
  getUserSummary: (
    userId: string,
    fallbackName?: string | null
  ) => ChatUserSummary
}

export function ChatChannelMembersSection(
  props: ChatChannelMembersSectionProps
) {
  const removeMutation = useRemoveChatMemberMutation()
  const memberIds = React.useMemo(
    () => new Set(props.members.map((m) => m.userId)),
    [props.members]
  )

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Members ({props.members.length})
      </h3>

      {!props.isDirect && (
        <ChannelMemberInviteBox
          channelId={props.channelId}
          memberIds={memberIds}
          allUsers={props.allUsers}
        />
      )}

      <div className="flex flex-col gap-1.5">
        {props.members.map((member) => {
          const isSelf = member.userId === props.currentUserId
          return (
            <ChannelMemberRow
              key={member.userId}
              member={member}
              user={props.getUserSummary(member.userId, member.displayName)}
              isSelf={isSelf}
              showRemove={props.canManageMembers && !isSelf && !props.isDirect}
              isRemoving={removeMutation.isPending}
              onRemove={() =>
                removeMutation.mutate({
                  path: { id: props.channelId, userId: member.userId },
                })
              }
            />
          )
        })}
      </div>
    </div>
  )
}
