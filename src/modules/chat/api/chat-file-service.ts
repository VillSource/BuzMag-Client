import { finalizeFileUpload } from '@/core/api/generated/clients/files/finalizeFileUpload';
import { getFileDownloadUrl } from '@/core/api/generated/clients/files/getFileDownloadUrl';
import { requestFileUploadUrl } from '@/core/api/generated/clients/files/requestFileUploadUrl';
import type { SendMessageAttachmentInput } from '@/core/api/generated/types/SendMessageAttachmentInput';
import { useMockDomainApis } from '@/core/utils/env';
import {
  normalizeDownloadUrlResponse,
  normalizeUploadUrlResponse,
} from '@/modules/chat/adapters/chat-adapter';

export interface UploadChatAttachmentParams {
  channelId: string;
  file: File;
  signal?: AbortSignal;
}

/**
 * 3-step Files upload lifecycle:
 * 1. POST /api/v1/files/upload-url -> presigned PUT URL + fileAssetId
 * 2. PUT raw file bytes to presigned URL
 * 3. POST /api/v1/files/{id}/finalize -> commit asset before attaching to message
 */
export async function uploadChatAttachment({
  channelId,
  file,
  signal,
}: UploadChatAttachmentParams): Promise<SendMessageAttachmentInput> {
  if (useMockDomainApis()) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const objectUrl = URL.createObjectURL(file);
    return {
      fileAssetId: `mock-file-${crypto.randomUUID()}`,
      url: objectUrl,
      contentType: file.type || 'application/octet-stream',
      fileName: file.name,
      sizeBytes: String(file.size),
    };
  }

  const contentType = file.type || 'application/octet-stream';
  const step1 = await requestFileUploadUrl({
    body: {
      ownerType: 'ChatChannel',
      ownerId: channelId,
      fileName: file.name,
      contentType,
      sizeBytes: String(file.size),
      visibility: 'Private',
      category: 'chat-attachment',
    },
    signal,
  });

  const { fileAssetId, uploadUrl, publicUrl, headers } = normalizeUploadUrlResponse(step1.data);
  if (!uploadUrl) {
    throw new Error('Upload URL was not returned by the Files service');
  }

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
      ...headers,
    },
    body: file,
    signal,
  });

  if (!putRes.ok) {
    throw new Error(`File upload failed (HTTP ${putRes.status})`);
  }

  if (fileAssetId) {
    await finalizeFileUpload({
      path: { id: fileAssetId },
      signal,
    });
  }

  return {
    fileAssetId,
    url: publicUrl || uploadUrl.split('?')[0] || '',
    contentType,
    fileName: file.name,
    sizeBytes: String(file.size),
  };
}

export async function resolveAttachmentUrl(params: {
  fileAssetId: string | null;
  fallbackUrl: string;
  inline?: boolean;
  signal?: AbortSignal;
}): Promise<string> {
  if (useMockDomainApis() || !params.fileAssetId) {
    return params.fallbackUrl;
  }

  const res = await getFileDownloadUrl({
    path: { id: params.fileAssetId },
    query: { inline: params.inline ?? false },
    signal: params.signal,
  });

  return normalizeDownloadUrlResponse(res.data) ?? params.fallbackUrl;
}
