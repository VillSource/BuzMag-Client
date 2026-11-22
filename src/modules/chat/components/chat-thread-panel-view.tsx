import type { ReactNode } from 'react';
import { Loader2, MessageSquareText, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/core/api/contracts';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { ChatComposerView } from '@/modules/chat/components/chat-composer-view';
import { ChatMessageItemView } from '@/modules/chat/components/chat-message-item-view';
import type {
  ChatAttachment,
  ChatMessageVM,
  ChatStagedAttachment,
} from '@/modules/chat/types/chat.types';

interface ChatThreadPanelViewProps {
  parentMessage: ChatMessageVM | null;
  replies: ChatMessageVM[];
  language: AppLanguage;
  isLoading: boolean;
  hasMoreOlder: boolean;
  isFetchingOlder: boolean;
  editingMessageId: string | null;
  canWrite: boolean;
  isArchived: boolean;
  composerValue: string;
  onComposerChange: (val: string) => void;
  onSendReply: () => void;
  stagedAttachments: ChatStagedAttachment[];
  onFilesAdded: (files: File[]) => void;
  onRemoveStagedAttachment: (localId: string) => void;
  isSending: boolean;
  renderAttachment: (attachment: ChatAttachment) => ReactNode;
  onLoadOlder: () => void;
  onClose: () => void;
  onStartEdit: (messageId: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, nextBody: string) => void;
  onRequestDelete: (messageId: string) => void;
  onTogglePin: (messageId: string, shouldPin: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string, currentlyReacted: boolean) => void;
}

export function ChatThreadPanelView({
  parentMessage,
  replies,
  language,
  isLoading,
  hasMoreOlder,
  isFetchingOlder,
  editingMessageId,
  canWrite,
  isArchived,
  composerValue,
  onComposerChange,
  onSendReply,
  stagedAttachments,
  onFilesAdded,
  onRemoveStagedAttachment,
  isSending,
  renderAttachment,
  onLoadOlder,
  onClose,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
  onTogglePin,
  onToggleReaction,
}: ChatThreadPanelViewProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-border px-3">
        <div className="flex items-center gap-2">
          <MessageSquareText className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t('chat.thread')}</h3>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <X className="size-4" />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1 py-3" viewportClassName="overscroll-contain [&>div]:!block">
        {parentMessage ? (
          <ChatMessageItemView
            vm={parentMessage}
            language={language}
            isEditing={editingMessageId === parentMessage.message.id}
            canWrite={canWrite}
            hideThreadButton
            renderAttachment={renderAttachment}
            onStartEdit={onStartEdit}
            onCancelEdit={onCancelEdit}
            onSaveEdit={onSaveEdit}
            onRequestDelete={onRequestDelete}
            onTogglePin={onTogglePin}
            onToggleReaction={onToggleReaction}
          />
        ) : null}

        <div className="my-2 flex items-center gap-2 px-4">
          <span className="text-[11px] font-medium text-muted-foreground">
            {t('chat.replyCount', { count: replies.length })}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {hasMoreOlder ? (
          <div className="my-2 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              disabled={isFetchingOlder}
              onClick={onLoadOlder}
            >
              {isFetchingOlder ? <Loader2 className="size-3.5 animate-spin" /> : null}
              <span>{t('chat.loadOlder')}</span>
            </Button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-0.5">
            {replies.map((vm) => (
              <ChatMessageItemView
                key={vm.message.clientTempId ?? vm.message.id}
                vm={vm}
                language={language}
                isEditing={editingMessageId === vm.message.id}
                canWrite={canWrite}
                hideThreadButton
                renderAttachment={renderAttachment}
                onStartEdit={onStartEdit}
                onCancelEdit={onCancelEdit}
                onSaveEdit={onSaveEdit}
                onRequestDelete={onRequestDelete}
                onTogglePin={onTogglePin}
                onToggleReaction={onToggleReaction}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      <ChatComposerView
        value={composerValue}
        onChange={onComposerChange}
        onSend={onSendReply}
        onFilesAdded={onFilesAdded}
        onRemoveStagedAttachment={onRemoveStagedAttachment}
        stagedAttachments={stagedAttachments}
        placeholder={t('chat.threadPlaceholder')}
        typingLabel={null}
        isImpersonating={!canWrite}
        isArchived={isArchived}
        canRestoreArchived={false}
        isSending={isSending}
        compact
      />
    </div>
  );
}
