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
  return (
    <form
      id="chat-create-channel-form"
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="chat-channel-name">Channel name</Label>
        <Input
          ref={nameInputRef}
          id="chat-channel-name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="e.g. product-launch"
          maxLength={80}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="chat-channel-desc">Description (optional)</Label>
        <Textarea
          id="chat-channel-desc"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="What is this channel about?"
          rows={2}
          maxLength={300}
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">Private channel</span>
          <span className="text-xs text-muted-foreground">
            Only invited members can view and join this channel.
          </span>
        </div>
        <Switch
          checked={isPrivate}
          onCheckedChange={onPrivateChange}
          aria-label="Private channel"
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
      title="Create Channel"
      description="Channels organize team discussions around topics or projects."
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="chat-create-channel-form"
            disabled={!name.trim() || createMutation.isPending}
          >
            {createMutation.isPending && <Spinner className="size-4" />}
            Create channel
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
