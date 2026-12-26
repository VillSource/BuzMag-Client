import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { Button } from "@/components/ui/button"
import { DrawerFooter } from "@/components/ui/drawer"
import { SheetFooter } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize } from "@/lib/files/file-categories"
import { formatFileDateTime } from "@/lib/files/file-view-helpers"

function DetailPropertyRow({
  label,
  value,
}: Readonly<{
  label: string
  value: React.ReactNode
}>) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="text-sm font-medium break-all">{value}</div>
    </div>
  )
}

export function FileDetailsProperties({
  file,
  isLoading,
}: Readonly<{
  file: NormalizedFileAsset
  isLoading: boolean
}>) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {["prop-1", "prop-2", "prop-3", "prop-4", "prop-5"].map((key, idx) => (
          <div key={key} className="flex flex-col gap-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className={idx % 2 === 0 ? "h-4 w-2/3" : "h-4 w-1/2"} />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <DetailPropertyRow label="Resource (Owner Type)" value={file.ownerType} />
      <DetailPropertyRow label="Owner ID" value={file.ownerId ?? "—"} />
      <DetailPropertyRow label="Content Type" value={file.contentType} />
      <DetailPropertyRow
        label="Size"
        value={`${formatFileSize(file.sizeBytes)} (${file.sizeBytes.toLocaleString()} bytes)`}
      />
      <DetailPropertyRow
        label="Uploaded"
        value={formatFileDateTime(file.createdAtUtc)}
      />
      {file.deletedOnUtc && (
        <DetailPropertyRow
          label="Deleted"
          value={formatFileDateTime(file.deletedOnUtc)}
        />
      )}
      {file.publicUrl && (
        <DetailPropertyRow
          label="Public URL"
          value={
            <span className="text-xs font-normal text-muted-foreground">
              {file.publicUrl}
            </span>
          }
        />
      )}
    </div>
  )
}

export function FileDetailsQuickActions({
  file,
  isDownloading = false,
  onPreview,
  onDownload,
  onCopyPublicUrl,
}: Readonly<{
  file: NormalizedFileAsset
  isDownloading?: boolean
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
}>) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => onPreview(file)}>
        <EyeIcon className="size-3.5" />
        Preview
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={isDownloading}
        onClick={() => onDownload(file)}
      >
        {isDownloading ? (
          <Spinner className="size-3.5" />
        ) : (
          <DownloadIcon className="size-3.5" />
        )}
        Download
      </Button>
      {file.visibility === "Public" && file.publicUrl && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onCopyPublicUrl(file)}
        >
          <CopyIcon className="size-3.5" />
          Copy link
        </Button>
      )}
    </div>
  )
}

function VisibilityToggleButton({
  nextVisibility,
  isUpdating,
  onClick,
}: Readonly<{
  nextVisibility: VisibilityKey
  isUpdating: boolean
  onClick: () => void
}>) {
  let icon: React.ReactNode = <LockIcon className="size-4" />
  if (isUpdating) {
    icon = <Spinner className="size-4" />
  } else if (nextVisibility === "Public") {
    icon = <GlobeIcon className="size-4" />
  }

  return (
    <Button
      variant="outline"
      className="flex-1"
      disabled={isUpdating}
      onClick={onClick}
    >
      {icon}
      Make {nextVisibility}
    </Button>
  )
}

export function FileDetailsFooter({
  file,
  isTrashView,
  canMutate,
  isUpdatingVisibility,
  isRestoring = false,
  variant = "sheet",
  onToggleVisibility,
  onRequestDelete,
  onRestore,
}: Readonly<{
  file: NormalizedFileAsset
  isTrashView: boolean
  canMutate: boolean
  isUpdatingVisibility: boolean
  isRestoring?: boolean
  variant?: "sheet" | "drawer"
  onToggleVisibility: (
    file: NormalizedFileAsset,
    nextVisibility: VisibilityKey
  ) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}>) {
  const nextVisibility: VisibilityKey =
    file.visibility === "Public" ? "Private" : "Public"
  const Footer = variant === "drawer" ? DrawerFooter : SheetFooter
  const footerClass =
    variant === "drawer"
      ? "shrink-0 border-t bg-popover pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      : "shrink-0 border-t bg-popover"

  if (isTrashView) {
    return (
      <Footer className={footerClass}>
        <Button
          className="w-full"
          disabled={isRestoring}
          onClick={() => onRestore(file)}
        >
          {isRestoring ? (
            <Spinner className="size-4" />
          ) : (
            <RotateCcwIcon className="size-4" />
          )}
          Restore file
        </Button>
      </Footer>
    )
  }

  if (!canMutate) {
    return null
  }

  return (
    <Footer className={footerClass}>
      <div className="flex w-full gap-2">
        <VisibilityToggleButton
          nextVisibility={nextVisibility}
          isUpdating={isUpdatingVisibility}
          onClick={() => onToggleVisibility(file, nextVisibility)}
        />
        <Button variant="destructive" onClick={() => onRequestDelete(file)}>
          <Trash2Icon className="size-4" />
          Trash
        </Button>
      </div>
    </Footer>
  )
}
