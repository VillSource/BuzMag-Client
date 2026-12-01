import { ChatAttachmentPreviewModal } from "@/components/chat/chat-attachment-preview-modal"
import { ChatMobileMessageDrawer } from "@/components/chat/chat-mobile-message-drawer"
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
  onCloseMobileMenu: () => void
  onClosePreview: () => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onReply: (msg: NormalizedChatMessage) => void
  onTogglePin: (msg: NormalizedChatMessage) => void
  onStartEdit: (msg: NormalizedChatMessage) => void
  onDelete: (id: string) => void
  onDownloadFile: (file: NormalizedFileAsset) => void
}

export function ChatThreadOverlays(props: ChatThreadOverlaysProps) {
  return (
    <>
      <ChatMobileMessageDrawer
        message={props.liveMobileMessage}
        currentUserId={props.currentUserId}
        canModerate={props.conversation.isCurrentUserAdmin}
        onOpenChange={(open) => !open && props.onCloseMobileMenu()}
        onToggleReaction={props.onToggleReaction}
        onReply={props.onReply}
        onTogglePin={props.onTogglePin}
        onStartEdit={props.onStartEdit}
        onDelete={props.onDelete}
      />

      <ChatAttachmentPreviewModal
        file={props.previewFile}
        onOpenChange={(open) => !open && props.onClosePreview()}
        onDownload={props.onDownloadFile}
      />
    </>
  )
}
