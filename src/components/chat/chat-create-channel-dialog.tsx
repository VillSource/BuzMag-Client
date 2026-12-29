import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useCreateChatChannelMutation } from "@/hooks/use-chat-mutations"
import { useIsMobile } from "@/hooks/use-mobile"

export interface ChatCreateChannelDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onChannelCreated: (channelId: string) => void
}

function CreateChannelFormFields({
  nameInputRef,
  name,
  description,
  isPrivate,
  onNameChange,
  onDescriptionChange,
  onPrivateChange,
  onSubmit,
}: Readonly<{
  nameInputRef: React.RefObject<HTMLInputElement | null>
  name: string
  description: string
  isPrivate: boolean
  onNameChange: (val: string) => void
  onDescriptionChange: (val: string) => void
  onPrivateChange: (val: boolean) => void
  onSubmit: (event: React.SyntheticEvent) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <form id="chat-create-channel-form" onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="chat-channel-name">
          {chatExtraT("chatExtra.text.channel_name", { defaultValue: "Channel name" })}
        </Label>
        <Input
          ref={nameInputRef}
          id="chat-channel-name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={chatExtraT("chatExtra.text.e_g_product_launch", {
            defaultValue: "e.g. product-launch",
          })}
          maxLength={80}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="chat-channel-desc">
          {chatExtraT("chatExtra.text.description_optional", {
            defaultValue: "Description (optional)",
          })}
        </Label>
        <Textarea
          id="chat-channel-desc"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder={chatExtraT("chatExtra.text.what_is_this_channel_about", {
            defaultValue: "What is this channel about?",
          })}
          rows={2}
          maxLength={300}
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">
            {chatExtraT("chatExtra.text.private_channel", { defaultValue: "Private channel" })}
          </span>
          <span className="text-xs text-muted-foreground">
            {chatExtraT("chatExtra.text.only_invited_members_can_view_and_join_this_channel", {
              defaultValue: "Only invited members can view and join this channel.",
            })}
          </span>
        </div>
        <Switch
          checked={isPrivate}
          onCheckedChange={onPrivateChange}
          aria-label={chatExtraT("chatExtra.text.private_channel", {
            defaultValue: "Private channel",
          })}
        />
      </div>
    </form>
  )
}

export function ChatCreateChannelDialog({
  open,
  onOpenChange,
  onChannelCreated,
}: Readonly<ChatCreateChannelDialogProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const isMobile = useIsMobile()
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [isPrivate, setIsPrivate] = React.useState(false)
  const nameInputRef = React.useRef<HTMLInputElement>(null)

  const resetForm = React.useCallback(() => {
    setName("")
    setDescription("")
    setIsPrivate(false)
  }, [])

  React.useEffect(() => {
    if (open && !isMobile) {
      window.requestAnimationFrame(() => nameInputRef.current?.focus())
    }
  }, [isMobile, open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const createMutation = useCreateChatChannelMutation((channelId) => {
    resetForm()
    onOpenChange(false)
    onChannelCreated(channelId)
  })

  const handleSubmit = (event: React.SyntheticEvent) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || createMutation.isPending) {
      return
    }
    createMutation.mutate({
      body: {
        name: trimmedName,
        description: description.trim() || null,
        isPrivate,
      },
    })
  }

  return (
    <ChatResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={chatExtraT("chatExtra.text.create_channel", { defaultValue: "Create Channel" })}
      description={chatExtraT(
        "chatExtra.text.channels_organize_team_discussions_around_topics_or_projects",
        { defaultValue: "Channels organize team discussions around topics or projects." }
      )}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            {chatExtraT("chatExtra.text.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            type="submit"
            form="chat-create-channel-form"
            disabled={!name.trim() || createMutation.isPending}
          >
            {createMutation.isPending && <Spinner className="size-4" />}
            {chatExtraT("chatExtra.text.create_channel_2", { defaultValue: "Create channel" })}
          </Button>
        </>
      }
    >
      <CreateChannelFormFields
        nameInputRef={nameInputRef}
        name={name}
        description={description}
        isPrivate={isPrivate}
        onNameChange={setName}
        onDescriptionChange={setDescription}
        onPrivateChange={setIsPrivate}
        onSubmit={handleSubmit}
      />
    </ChatResponsiveModal>
  )
}
