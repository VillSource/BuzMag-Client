import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArchiveIcon, ArchiveRestoreIcon, LogOutIcon } from "lucide-react"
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
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  useArchiveChatChannelMutation,
  useRemoveChatMemberMutation,
  useRestoreChatChannelMutation,
} from "@/hooks/use-chat-mutations"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function LifecycleConfirmDialog({
  confirmKind,
  title,
  isBusy,
  onClose,
  onConfirm,
}: Readonly<{
  confirmKind: "leave" | "archive" | null
  title: string
  isBusy: boolean
  onClose: () => void
  onConfirm: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const isArchive = confirmKind === "archive"
  return (
    <AlertDialog
      open={Boolean(confirmKind)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) {
          onClose()
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {chatExtraT(
              isArchive ? "chatExtra.text.archive_question" : "chatExtra.text.leave_question"
            )}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {chatExtraT(
              isArchive ? "chatExtra.text.archive_description" : "chatExtra.text.leave_description",
              { title }
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>
            {chatExtraT("chatExtra.text.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isBusy} onClick={onConfirm}>
            {isBusy && <Spinner className="size-3.5" />}
            {chatExtraT(isArchive ? "chatExtra.text.archive" : "chatExtra.text.leave")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function AdminArchiveOrRestoreButton({
  isArchived,
  isBusy,
  isArchiving,
  isRestoring,
  onArchive,
  onRestore,
}: Readonly<{
  isArchived: boolean
  isBusy: boolean
  isArchiving: boolean
  isRestoring: boolean
  onArchive: () => void
  onRestore: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (isArchived) {
    return (
      <Button variant="secondary" size="sm" disabled={isBusy} onClick={onRestore}>
        {isRestoring ? <Spinner className="size-4" /> : <ArchiveRestoreIcon className="size-4" />}
        {chatExtraT("chatExtra.text.restore_channel", { defaultValue: "Restore channel" })}
      </Button>
    )
  }
  return (
    <Button variant="destructive" size="sm" disabled={isBusy} onClick={onArchive}>
      {isArchiving ? <Spinner className="size-4" /> : <ArchiveIcon className="size-4" />}
      {chatExtraT("chatExtra.text.archive_channel", { defaultValue: "Archive channel" })}
    </Button>
  )
}

export function ChannelLifecycleActions({
  conversation,
  currentUserId,
  canAdmin,
  onDone,
}: Readonly<{
  conversation: ResolvedChatConversation
  currentUserId: string
  canAdmin: boolean
  onDone: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const [confirmKind, setConfirmKind] = React.useState<"leave" | "archive" | null>(null)
  const archiveMutation = useArchiveChatChannelMutation(() => {
    setConfirmKind(null)
    onDone()
  })
  const restoreMutation = useRestoreChatChannelMutation()
  const leaveMutation = useRemoveChatMemberMutation(
    () => {
      setConfirmKind(null)
      onDone()
    },
    {
      errorTitle: chatExtraT("chatExtra.text.leave_failed"),
      successTitle: chatExtraT("chatExtra.text.left_channel"),
    }
  )

  const isBusy = archiveMutation.isPending || restoreMutation.isPending || leaveMutation.isPending

  const handleConfirm = () => {
    if (confirmKind === "leave" && currentUserId) {
      leaveMutation.mutate({
        path: { id: conversation.id, userId: currentUserId },
      })
    } else if (confirmKind === "archive") {
      archiveMutation.mutate({ path: { id: conversation.id } })
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        {currentUserId && (
          <Button
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => setConfirmKind("leave")}
          >
            {leaveMutation.isPending ? (
              <Spinner className="size-4" />
            ) : (
              <LogOutIcon className="size-4" />
            )}
            {chatExtraT("chatExtra.text.leave_channel", { defaultValue: "Leave channel" })}
          </Button>
        )}

        {canAdmin && (
          <AdminArchiveOrRestoreButton
            isArchived={conversation.isArchived}
            isBusy={isBusy}
            isArchiving={archiveMutation.isPending}
            isRestoring={restoreMutation.isPending}
            onArchive={() => setConfirmKind("archive")}
            onRestore={() => restoreMutation.mutate({ path: { id: conversation.id } })}
          />
        )}
      </div>

      <LifecycleConfirmDialog
        confirmKind={confirmKind}
        title={conversation.title}
        isBusy={isBusy}
        onClose={() => setConfirmKind(null)}
        onConfirm={handleConfirm}
      />
    </>
  )
}
