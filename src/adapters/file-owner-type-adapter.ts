import type { VisibilityKey } from "@/api/generated/types/Visibility"

export type FileResourceIconKey =
  | "hard-drive"
  | "message-square"
  | "user-circle"
  | "folder"

export interface FileOwnerTypeResource {
  /** API `ownerType` value (e.g. "MyFiles", "ChatChannel", "User") */
  ownerType: string
  /** Display name in the left resource panel */
  label: string
  /** Short description shown in tooltips / header subtitles */
  description: string
  /** Icon key rendered in the left resource list */
  icon: FileResourceIconKey
  /** Whether users can upload directly into this resource */
  allowUpload: boolean
  /** When true, this resource is view-only (no upload, visibility change, or delete) */
  isReadOnly: boolean
  /** Default visibility when uploading into this resource */
  defaultVisibility: VisibilityKey
}

/**
 * Adapter contract for fetching the list of supported file `ownerType` resources.
 *
 * Phase 1 uses `StaticFileOwnerTypeAdapter`.
 * Next phase: implement `ApiFileOwnerTypeAdapter` calling the backend endpoint
 * and swap the singleton export in `src/adapters/index.ts`.
 */
export interface IFileOwnerTypeAdapter {
  getOwnerTypes(): Promise<FileOwnerTypeResource[]>
}

export const STATIC_FILE_OWNER_TYPES: readonly FileOwnerTypeResource[] = [
  {
    ownerType: "MyFiles",
    label: "My Files",
    description: "Personal drive documents, images, and archives",
    icon: "hard-drive",
    allowUpload: true,
    isReadOnly: false,
    defaultVisibility: "Private",
  },
  {
    ownerType: "ChatChannel",
    label: "Chat Channels",
    description: "Attachments uploaded inside chat channels",
    icon: "message-square",
    allowUpload: false,
    isReadOnly: true,
    defaultVisibility: "Private",
  },
  {
    ownerType: "User",
    label: "Profile Images",
    description: "User profile photos and avatar assets",
    icon: "user-circle",
    allowUpload: false,
    isReadOnly: true,
    defaultVisibility: "Public",
  },
]

export class StaticFileOwnerTypeAdapter implements IFileOwnerTypeAdapter {
  async getOwnerTypes(): Promise<FileOwnerTypeResource[]> {
    return structuredClone([...STATIC_FILE_OWNER_TYPES])
  }
}
