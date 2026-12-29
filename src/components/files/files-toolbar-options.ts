import type {
  FilesCategoryFilter,
  FilesSortKey,
  FilesVisibilityFilter,
} from "@/lib/files/file-view-helpers"

export const CATEGORY_OPTIONS: readonly { value: FilesCategoryFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "Image", label: "Images" },
  { value: "Document", label: "Documents" },
  { value: "Archive", label: "Archives" },
]

export const VISIBILITY_OPTIONS: readonly { value: FilesVisibilityFilter; label: string }[] = [
  { value: "all", label: "All visibility" },
  { value: "Public", label: "Public" },
  { value: "Private", label: "Private" },
]

export const SORT_OPTIONS: readonly { value: FilesSortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "size-desc", label: "Largest first" },
]
