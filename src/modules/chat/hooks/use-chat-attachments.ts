import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { SendMessageAttachmentInput } from '@/core/api/generated/types/SendMessageAttachmentInput';
import {
  resolveAttachmentUrl,
  uploadChatAttachment,
} from '@/modules/chat/api/chat-file-service';
import type {
  ChatAttachment,
  ChatStagedAttachment,
} from '@/modules/chat/types/chat.types';

/**
 * Manages staged file uploads (3-step Files pipeline) & private attachment downloads.
 */
export function useChatAttachments(channelId: string | undefined) {
  const { t } = useTranslation();
  const [staged, setStaged] = useState<ChatStagedAttachment[]>([]);

  // Clear staged files when switching channels
  useEffect(() => {
    setStaged([]);
  }, [channelId]);

  const addFiles = useCallback(
    (files: File[]) => {
      if (!channelId || files.length === 0) return;

      for (const file of files) {
        const localId = crypto.randomUUID();
        const previewUrl = file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : undefined;

        setStaged((prev) => [
          ...prev,
          { localId, file, status: 'uploading', previewUrl },
        ]);

        void uploadChatAttachment({ channelId, file })
          .then((result) => {
            setStaged((prev) =>
              prev.map((item) =>
                item.localId === localId
                  ? { ...item, status: 'ready', result }
                  : item,
              ),
            );
          })
          .catch((error: unknown) => {
            const msg = error instanceof Error ? error.message : t('chat.uploadFailed');
            toast.error(msg);
            setStaged((prev) =>
              prev.map((item) =>
                item.localId === localId
                  ? { ...item, status: 'error', error: msg }
                  : item,
              ),
            );
          });
      }
    },
    [channelId, t],
  );

  const removeStaged = useCallback((localId: string) => {
    setStaged((prev) => {
      const target = prev.find((i) => i.localId === localId);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.localId !== localId);
    });
  }, []);

  const clearStaged = useCallback(() => {
    setStaged((prev) => {
      for (const item of prev) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
  }, []);

  const readyInputs: SendMessageAttachmentInput[] = staged
    .filter((i): i is ChatStagedAttachment & { result: SendMessageAttachmentInput } =>
      i.status === 'ready' && Boolean(i.result),
    )
    .map((i) => i.result);

  const downloadAttachment = useCallback(async (attachment: ChatAttachment) => {
    try {
      const url = await resolveAttachmentUrl({
        fileAssetId: attachment.fileAssetId,
        fallbackUrl: attachment.url,
        inline: false,
      });
      if (!url) return;
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = attachment.fileName;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    }
  }, []);

  return {
    staged,
    readyInputs,
    addFiles,
    removeStaged,
    clearStaged,
    downloadAttachment,
  };
}
