import * as React from "react"
import { ArchiveIcon, ArchiveRestoreIcon, LogOutIcon } from "lucide-react"
import { ChatChannelMembersSection } from "@/components/chat/chat-channel-members-section"
import { ChatResponsivePanel } from "@/components/chat/chat-responsive-panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  useArchiveChatChannelMutation,
  useRemoveChatMemberMutation,
  useRestoreChatChannelMutation,
  useUpdateChatChannelMutation,
} from "@/hooks/use-chat-mutations"
import type {
  ChatUserSummary,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

function ChannelSettingsEditor({
  conversation,
}: {
  conversation: ResolvedChatConversation
}) {
  const [name, setName] = React.useState(conversation.raw.name ?? "")
  const [description, setDescription] = React.useState(
    conversation.raw.description ?? ""
  )
  const [isPrivate, setIsPrivate] = React.useState(conversation.isPrivate)
  const updateMutation = useUpdateChatChannelMutation()

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      return
    }
    updateMutation.mutate({
      path: { id: conversation.id },
      body: {
        name: name.trim(),
        description: description.trim() || null,
        isPrivate,
      },
    })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Channel Settings
      </h3>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-channel-name">Name</Label>
        <Input
          id="edit-channel-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-channel-desc">Description</Label>
        <Textarea
          id="edit-channel-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border p-2.5">
        <span className="text-sm">Private channel</span>
        <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
      </div>

      <Button
        type="submit"
        size="sm"
        disabled={!name.trim() || updateMutation.isPending}
      >
        {updateMutation.isPending && <Spinner className="size-3.5" />}
        Save changes
      </Button>
    </form>
  )
}

function ChannelLifecycleActions({
  conversation,
  currentUserId,
  canAdmin,
  onDone,
}: {
  conversation: ResolvedChatConversation
  currentUserId: string
  canAdmin: boolean
  onDone: () => void
}) {
  const archiveMutation = useArchiveChatChannelMutation(onDone)
  const restoreMutation = useRestoreChatChannelMutation()
  const leaveMutation = useRemoveChatMemberMutation(onDone)

  return (
    <div className="flex flex-col gap-2">
      {currentUserId && (
        <Button
          variant="outline"
          size="sm"
          disabled={leaveMutation.isPending}
          onClick={() =>
            leaveMutation.mutate({
              path: { id: conversation.id, userId: currentUserId },
            })
          }
        >
          <LogOutIcon className="size-4" />
          Leave channel
        </Button>
      )}

      {canAdmin &&
        (conversation.isArchived ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={restoreMutation.isPending}
            onClick={() =>
              restoreMutation.mutate({ path: { id: conversation.id } })
            }
          >
            <ArchiveRestoreIcon className="size-4" />
            Restore channel
          </Button>
        ) : (
          <Button
            variant="destructive"
            size="sm"
            disabled={archiveMutation.isPending}
            onClick={() =>
              archiveMutation.mutate({ path: { id: conversation.id } })
            }
          >
            <ArchiveIcon className="size-4" />
            Archive channel
          </Button>
        ))}
    </div>
  )
}

export interface ChatChannelDetailsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversation: ResolvedChatConversation | undefined
  allUsers: ChatUserSummary[]
  currentUserId: string
  getUserSummary: (
    userId: string,
    fallbackName?: string | null
  ) => ChatUserSummary
  onLeftOrArchived: () => void
}

export function ChatChannelDetailsSheet(props: ChatChannelDetailsSheetProps) {
  const { conversation } = props
  if (!conversation) {
    return null
  }

  const isDirect = conversation.kind === "direct"
  const canAdmin = conversation.isCurrentUserAdmin && !isDirect

  return (
    <ChatResponsivePanel
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={conversation.title}
      description={conversation.subtitle}
    >
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-5 p-4">
          {canAdmin && (
            <>
              <ChannelSettingsEditor
                key={conversation.id}
                conversation={conversation}
              />
              <Separator />
            </>
          )}

          <ChatChannelMembersSection
            channelId={conversation.id}
            members={conversation.raw.members}
            allUsers={props.allUsers}
            currentUserId={props.currentUserId}
            canManageMembers={canAdmin}
            isDirect={isDirect}
            getUserSummary={props.getUserSummary}
          />

          {!isDirect && (
            <>
              <Separator />
              <ChannelLifecycleActions
                conversation={conversation}
                currentUserId={props.currentUserId}
                canAdmin={canAdmin}
                onDone={() => {
                  props.onOpenChange(false)
                  props.onLeftOrArchived()
                }}
              />
            </>
          )}
        </div>
      </ScrollArea>
    </ChatResponsivePanel>
  )
}
