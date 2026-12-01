import * as React from "react"
import { CheckIcon, SearchIcon, UserPlusIcon, XIcon } from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useFindOrCreateDmChannelMutation } from "@/hooks/use-chat-mutations"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

function SelectedRecipientsBar({
  selectedIds,
  users,
  onToggle,
}: {
  selectedIds: string[]
  users: ChatUserSummary[]
  onToggle: (userId: string) => void
}) {
  if (selectedIds.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {selectedIds.map((id) => {
        const found = users.find((u) => u.id === id)
        return (
          <Badge key={id} variant="secondary" className="gap-1 pr-1">
            <span className="max-w-36 truncate">
              {found?.name ?? id.slice(0, 12)}
            </span>
            <button
              type="button"
              onClick={() => onToggle(id)}
              className="rounded-full p-0.5 hover:bg-muted"
              aria-label="Remove recipient"
            >
              <XIcon className="size-3" />
            </button>
          </Badge>
        )
      })}
    </div>
  )
}

function UserPickerScrollList({
  users,
  selectedIds,
  onToggle,
}: {
  users: ChatUserSummary[]
  selectedIds: string[]
  onToggle: (userId: string) => void
}) {
  return (
    <ScrollArea className="h-52 rounded-lg border">
      <div className="flex flex-col gap-1 p-2">
        {users.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No directory matches found. You can also add a User ID below.
          </p>
        ) : (
          users.map((user) => {
            const isSelected = selectedIds.includes(user.id)
            return (
              <button
                key={user.id}
                type="button"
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
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    )}
                  </div>
                </div>
                {isSelected && (
                  <CheckIcon className="size-4 shrink-0 text-primary" />
                )}
              </button>
            )
          })
        )}
      </div>
    </ScrollArea>
  )
}

function ManualUserIdAdder({ onAddId }: { onAddId: (id: string) => void }) {
  const [manualUserId, setManualUserId] = React.useState("")
  const submit = () => {
    const trimmed = manualUserId.trim()
    if (trimmed) {
      onAddId(trimmed)
      setManualUserId("")
    }
  }
  return (
    <div className="flex items-center gap-2">
      <Input
        value={manualUserId}
        onChange={(e) => setManualUserId(e.target.value)}
        placeholder="Or enter User ID (UUID)..."
        onKeyDown={(e) => {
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
        Add
      </Button>
    </div>
  )
}

export interface ChatNewDmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  users: ChatUserSummary[]
  currentUserId: string
  onDmReady: (channelId: string) => void
}

export function ChatNewDmDialog(props: ChatNewDmDialogProps) {
  const [search, setSearch] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])

  const dmMutation = useFindOrCreateDmChannelMutation((channelId) => {
    setSelectedIds([])
    setSearch("")
    props.onOpenChange(false)
    props.onDmReady(channelId)
  })

  const filteredUsers = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return props.users
      .filter((u) => u.id !== props.currentUserId)
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          (u.email?.toLowerCase().includes(q) ?? false) ||
          (u.userName?.toLowerCase().includes(q) ?? false)
      )
  }, [props.currentUserId, props.users, search])

  const toggleUser = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    )
  }

  return (
    <ChatResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title="New Direct Message"
      description="Select one teammate for a 1:1 chat or multiple for a group DM."
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => props.onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={selectedIds.length === 0 || dmMutation.isPending}
            onClick={() =>
              dmMutation.mutate({ body: { userIds: selectedIds } })
            }
          >
            {dmMutation.isPending && <Spinner className="size-4" />}
            Start conversation
          </Button>
        </>
      }
    >
      <SelectedRecipientsBar
        selectedIds={selectedIds}
        users={props.users}
        onToggle={toggleUser}
      />

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people by name or email..."
          className="pl-8"
        />
      </div>

      <UserPickerScrollList
        users={filteredUsers}
        selectedIds={selectedIds}
        onToggle={toggleUser}
      />

      <ManualUserIdAdder
        onAddId={(id) =>
          setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
      />
    </ChatResponsiveModal>
  )
}
