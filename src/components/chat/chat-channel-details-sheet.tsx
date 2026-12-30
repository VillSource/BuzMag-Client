import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChannelLifecycleActions } from "@/components/chat/chat-channel-lifecycle-actions"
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
import { useUpdateChatChannelMutation } from "@/hooks/use-chat-mutations"
import type { ChatUserSummary, ResolvedChatConversation } from "@/lib/chat/chat-types"

function ChannelSettingsEditor({
  conversation,
}: Readonly<{
  conversation: ResolvedChatConversation
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const initialName = conversation.raw.name ?? ""
  const initialDescription = conversation.raw.description ?? ""
  const initialPrivate = conversation.isPrivate

  const [name, setName] = React.useState(initialName)
  const [description, setDescription] = React.useState(initialDescription)
  const [isPrivate, setIsPrivate] = React.useState(initialPrivate)
  const updateMutation = useUpdateChatChannelMutation()

  const isDirty =
    name.trim() !== initialName.trim() ||
    description.trim() !== initialDescription.trim() ||
    isPrivate !== initialPrivate

  const handleSave = (event: React.SyntheticEvent) => {
    event.preventDefault()
    if (!name.trim() || !isDirty || updateMutation.isPending) {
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
        {chatExtraT("chatExtra.text.channel_settings", { defaultValue: "Channel Settings" })}
      </h3>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-channel-name">
          {chatExtraT("chatExtra.text.name", { defaultValue: "Name" })}
        </Label>
        <Input
          id="edit-channel-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-channel-desc">
          {chatExtraT("chatExtra.text.description", { defaultValue: "Description" })}
        </Label>
        <Textarea
          id="edit-channel-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={300}
          rows={2}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border p-2.5">
        <Label htmlFor="edit-channel-private" className="cursor-pointer text-sm">
          {chatExtraT("chatExtra.text.private_channel", { defaultValue: "Private channel" })}
        </Label>
        <Switch
          id="edit-channel-private"
          checked={isPrivate}
          onCheckedChange={setIsPrivate}
          aria-label={chatExtraT("chatExtra.text.private_channel", {
            defaultValue: "Private channel",
          })}
        />
      </div>

      <Button
        type="submit"
        size="sm"
        disabled={!name.trim() || !isDirty || updateMutation.isPending}
      >
        {updateMutation.isPending && <Spinner className="size-3.5" />}
        {chatExtraT("chatExtra.text.save_changes", { defaultValue: "Save changes" })}
      </Button>
    </form>
  )
}

export interface ChatChannelDetailsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversation: ResolvedChatConversation | undefined
  allUsers: ChatUserSummary[]
  currentUserId: string
  getUserSummary: (userId: string, fallbackName?: string | null) => ChatUserSummary
  onLeftOrArchived: () => void
}

export function ChatChannelDetailsSheet(props: Readonly<ChatChannelDetailsSheetProps>) {
  const { conversation } = props
  if (!conversation) {
    return null
  }

  const isDirect = conversation.kind === "direct"
  const canAdmin = conversation.isCurrentUserAdmin && !isDirect
  const editorKey = `${conversation.id}:${conversation.raw.name ?? ""}:${conversation.raw.description ?? ""}:${String(conversation.isPrivate)}:${String(props.open)}`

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
              <ChannelSettingsEditor key={editorKey} conversation={conversation} />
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
            isArchived={conversation.isArchived}
            open={props.open}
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
