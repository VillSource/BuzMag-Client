import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SearchIcon } from "lucide-react"
import {
  ManualUserIdAdder,
  SelectedRecipientsBar,
  UserPickerScrollList,
} from "@/components/chat/chat-new-dm-parts"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useFindOrCreateDmChannelMutation } from "@/hooks/use-chat-mutations"
import { useIsMobile } from "@/hooks/use-mobile"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

export interface ChatNewDmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  users: ChatUserSummary[]
  currentUserId: string
  isLoadingUsers?: boolean
  isUsersError?: boolean
  onRetryUsers?: () => void
  onDmReady: (channelId: string) => void
}

function filterDmCandidates(
  users: ChatUserSummary[],
  currentUserId: string,
  search: string
): ChatUserSummary[] {
  const q = search.trim().toLowerCase()
  return users
    .filter((u) => u.id !== currentUserId)
    .filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        (u.email?.toLowerCase().includes(q) ?? false) ||
        (u.userName?.toLowerCase().includes(q) ?? false)
    )
}

export function ChatNewDmDialog(props: Readonly<ChatNewDmDialogProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const isMobile = useIsMobile()
  const [search, setSearch] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [resetKey, setResetKey] = React.useState(0)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (props.open && !isMobile) {
      window.requestAnimationFrame(() => searchInputRef.current?.focus())
    }
  }, [isMobile, props.open])

  const resetDialog = React.useCallback(() => {
    setSelectedIds([])
    setSearch("")
    setResetKey((k) => k + 1)
  }, [])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetDialog()
    }
    props.onOpenChange(nextOpen)
  }

  const dmMutation = useFindOrCreateDmChannelMutation((channelId) => {
    resetDialog()
    props.onOpenChange(false)
    props.onDmReady(channelId)
  })

  const filteredUsers = React.useMemo(
    () => filterDmCandidates(props.users, props.currentUserId, search),
    [props.currentUserId, props.users, search]
  )

  const toggleUser = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  return (
    <ChatResponsiveModal
      open={props.open}
      onOpenChange={handleOpenChange}
      title={chatExtraT("chatExtra.text.new_direct_message", {
        defaultValue: "New Direct Message",
      })}
      description={chatExtraT(
        "chatExtra.text.select_one_teammate_for_a_1_1_chat_or_multiple_for_a_group_dm",
        { defaultValue: "Select one teammate for a 1:1 chat or multiple for a group DM." }
      )}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            {chatExtraT("chatExtra.text.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            type="button"
            disabled={selectedIds.length === 0 || dmMutation.isPending}
            onClick={() => dmMutation.mutate({ body: { userIds: selectedIds } })}
          >
            {dmMutation.isPending && <Spinner className="size-4" />}
            {chatExtraT("chatExtra.text.start_conversation", {
              defaultValue: "Start conversation",
            })}
          </Button>
        </>
      }
    >
      <SelectedRecipientsBar selectedIds={selectedIds} users={props.users} onToggle={toggleUser} />
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={chatExtraT("chatExtra.text.search_people_by_name_or_email", {
            defaultValue: "Search people by name or email...",
          })}
          className="pl-8"
        />
      </div>
      <UserPickerScrollList
        users={filteredUsers}
        selectedIds={selectedIds}
        isLoading={props.isLoadingUsers}
        isError={props.isUsersError}
        onRetry={props.onRetryUsers}
        onToggle={toggleUser}
      />
      <ManualUserIdAdder
        key={resetKey}
        currentUserId={props.currentUserId}
        onAddId={(id) => setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))}
      />
    </ChatResponsiveModal>
  )
}
