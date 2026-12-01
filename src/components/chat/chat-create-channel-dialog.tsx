import * as React from "react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useCreateChatChannelMutation } from "@/hooks/use-chat-mutations"

export interface ChatCreateChannelDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onChannelCreated: (channelId: string) => void
}

export function ChatCreateChannelDialog({
  open,
  onOpenChange,
  onChannelCreated,
}: ChatCreateChannelDialogProps) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [isPrivate, setIsPrivate] = React.useState(false)

  const createMutation = useCreateChatChannelMutation((channelId) => {
    setName("")
    setDescription("")
    setIsPrivate(false)
    onOpenChange(false)
    onChannelCreated(channelId)
  })

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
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
      onOpenChange={onOpenChange}
      title="Create Channel"
      description="Channels organize team discussions around topics or projects."
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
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
      <form
        id="chat-create-channel-form"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="chat-channel-name">Channel name</Label>
          <Input
            id="chat-channel-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            onChange={(e) => setDescription(e.target.value)}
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
            onCheckedChange={setIsPrivate}
            aria-label="Private channel"
          />
        </div>
      </form>
    </ChatResponsiveModal>
  )
}
