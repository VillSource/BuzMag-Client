import { ChatAttachmentPreviewModal } from "@/components/chat/chat-attachment-preview-modal"
import { ChatMobileMessageDrawer } from "@/components/chat/chat-mobile-message-drawer"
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
import { Spinner } from "@/components/ui/spinner"
import type {
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export interface ChatThreadOverlaysProps {
  conversation: ResolvedChatConversation
  currentUserId: string
  liveMobileMessage: NormalizedChatMessage | null
  previewFile: NormalizedFileAsset | null
  pendingDeleteId: string | null
  isPinning?: boolean
  isDeletingMessage?: boolean
  isDownloadingPreview?: boolean
  onCloseMobileMenu: () => void
  onClosePreview: () => void
  onCloseDeleteConfirm: () => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onReply: (msg: NormalizedChatMessage) => void
  onTogglePin: (msg: NormalizedChatMessage) => void
  onStartEdit: (msg: NormalizedChatMessage) => void
  onRequestDelete: (id: string) => void
  onConfirmDelete: (id: string) => void
  onDownloadFile: (file: NormalizedFileAsset) => void
}

export function ChatThreadOverlays(props: Readonly<ChatThreadOverlaysProps>) {
  const isDeleting = Boolean(props.isDeletingMessage)

  return (
    <>
      <ChatMobileMessageDrawer
        message={props.liveMobileMessage}
        currentUserId={props.currentUserId}
        canModerate={props.conversation.isCurrentUserAdmin}
        isPinning={props.isPinning}
        onOpenChange={(open) => !open && props.onCloseMobileMenu()}
        onToggleReaction={props.onToggleReaction}
        onReply={props.onReply}
        onTogglePin={props.onTogglePin}
        onStartEdit={props.onStartEdit}
        onDelete={props.onRequestDelete}
      />

      <ChatAttachmentPreviewModal
        file={props.previewFile}
        isDownloading={props.isDownloadingPreview}
        onOpenChange={(open) => !open && props.onClosePreview()}
        onDownload={props.onDownloadFile}
      />

      <AlertDialog
        open={Boolean(props.pendingDeleteId)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            props.onCloseDeleteConfirm()
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete message?</AlertDialogTitle>
            <AlertDialogDescription>
              This message will be permanently deleted for everyone in this
              conversation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting || !props.pendingDeleteId}
              onClick={() => {
                if (props.pendingDeleteId) {
                  props.onConfirmDelete(props.pendingDeleteId)
                }
              }}
            >
              {isDeleting && <Spinner className="size-3.5" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
