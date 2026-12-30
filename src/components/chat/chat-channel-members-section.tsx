import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { UserMinusIcon } from "lucide-react"
import { ChannelMemberInviteBox } from "@/components/chat/chat-channel-invite-box"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useRemoveChatMemberMutation } from "@/hooks/use-chat-mutations"
import type { ChatUserSummary, NormalizedChannelMember } from "@/lib/chat/chat-types"

function ChannelMemberRow({
  member,
  user,
  isSelf,
  showRemove,
  isRemoving,
  onRemove,
}: Readonly<{
  member: NormalizedChannelMember
  user: ChatUserSummary
  isSelf: boolean
  showRemove: boolean
  isRemoving: boolean
  onRemove: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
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
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 truncate text-sm font-medium">
              {user.name}
              {isSelf ? chatExtraT("chatExtra.text.you") : ""}
            </span>
            {member.role === "admin" && (
              <Badge variant="secondary" className="shrink-0 whitespace-nowrap text-[10px]">
                {chatExtraT("chatExtra.text.admin", { defaultValue: "Admin" })}
              </Badge>
            )}
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {user.online
              ? chatExtraT("chatExtra.text.online")
              : user.email || chatExtraT("chatExtra.text.offline")}
          </span>
        </div>
      </div>

      {showRemove && (
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={isRemoving}
          onClick={onRemove}
          aria-label={chatExtraT("chatExtra.text.remove_named", { name: user.name })}
          className="shrink-0"
        >
          {isRemoving ? (
            <Spinner className="size-3.5" />
          ) : (
            <UserMinusIcon className="size-3.5 text-destructive" />
          )}
        </Button>
      )}
    </div>
  )
}

function RemoveMemberConfirmDialog({
  target,
  isPending,
  onClose,
  onConfirm,
}: Readonly<{
  target: { userId: string; name: string } | null
  isPending: boolean
  onClose: () => void
  onConfirm: (userId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <AlertDialog
      open={Boolean(target)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onClose()
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {chatExtraT("chatExtra.text.remove_member", { defaultValue: "Remove member?" })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {chatExtraT("chatExtra.text.remove", { defaultValue: "Remove" })}{" "}
            <span className="font-medium text-foreground">{target?.name}</span>{" "}
            {chatExtraT("chatExtra.text.from_this_channel_they_can_be_re_invited_later", {
              defaultValue: "from this channel? They can be re-invited later.",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {chatExtraT("chatExtra.text.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending || !target}
            onClick={() => {
              if (target) {
                onConfirm(target.userId)
              }
            }}
          >
            {isPending && <Spinner className="size-3.5" />}
            {chatExtraT("chatExtra.text.remove", { defaultValue: "Remove" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export interface ChatChannelMembersSectionProps {
  channelId: string
  members: NormalizedChannelMember[]
  allUsers: ChatUserSummary[]
  currentUserId: string
  canManageMembers: boolean
  isDirect: boolean
  isArchived?: boolean
  open?: boolean
  getUserSummary: (userId: string, fallbackName?: string | null) => ChatUserSummary
}

export function ChatChannelMembersSection(props: Readonly<ChatChannelMembersSectionProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const [confirmRemove, setConfirmRemove] = React.useState<{
    userId: string
    name: string
  } | null>(null)
  const [removingUserId, setRemovingUserId] = React.useState<string | null>(null)
  const removeMutation = useRemoveChatMemberMutation(() => setConfirmRemove(null), {
    successTitle: chatExtraT("chatExtra.text.member_removed"),
  })
  const memberIds = React.useMemo(
    () => new Set(props.members.map((m) => m.userId)),
    [props.members]
  )

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Members ({props.members.length})
      </h3>

      {!props.isDirect && props.canManageMembers && !props.isArchived && (
        <ChannelMemberInviteBox
          key={`${props.channelId}:${String(props.open)}`}
          channelId={props.channelId}
          memberIds={memberIds}
          allUsers={props.allUsers}
        />
      )}

      <div className="flex flex-col gap-1.5">
        {props.members.map((member) => {
          const isSelf = member.userId === props.currentUserId
          const summary = props.getUserSummary(member.userId, member.displayName)
          return (
            <ChannelMemberRow
              key={member.userId}
              member={member}
              user={summary}
              isSelf={isSelf}
              showRemove={props.canManageMembers && !isSelf && !props.isDirect && !props.isArchived}
              isRemoving={removingUserId === member.userId}
              onRemove={() => setConfirmRemove({ userId: member.userId, name: summary.name })}
            />
          )
        })}
      </div>

      <RemoveMemberConfirmDialog
        target={confirmRemove}
        isPending={removeMutation.isPending}
        onClose={() => setConfirmRemove(null)}
        onConfirm={(userId) => {
          setRemovingUserId(userId)
          removeMutation.mutate(
            { path: { id: props.channelId, userId } },
            { onSettled: () => setRemovingUserId(null) }
          )
        }}
      />
    </div>
  )
}
