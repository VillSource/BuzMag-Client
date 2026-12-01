import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  GlobeIcon,
  InfoIcon,
  LockIcon,
  MoreVerticalIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export interface FileItemActionsMenuProps {
  file: NormalizedFileAsset
  isTrashView: boolean
  canMutate: boolean
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onInspect: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
  onToggleVisibility: (
    file: NormalizedFileAsset,
    nextVisibility: VisibilityKey
  ) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

export function FileItemActionsMenu({
  file,
  isTrashView,
  canMutate,
  onPreview,
  onDownload,
  onInspect,
  onCopyPublicUrl,
  onToggleVisibility,
  onRequestDelete,
  onRestore,
}: FileItemActionsMenuProps) {
  const nextVisibility: VisibilityKey =
    file.visibility === "Public" ? "Private" : "Public"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${file.originalFileName}`}
            onClick={(event) => event.stopPropagation()}
          />
        }
      >
        <MoreVerticalIcon className="size-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-48"
        onClick={(event) => event.stopPropagation()}
      >
        {isTrashView ? (
          <>
            <DropdownMenuItem onClick={() => onInspect(file)}>
              <InfoIcon />
              File details
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onRestore(file)}>
              <RotateCcwIcon />
              Restore file
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem onClick={() => onPreview(file)}>
              <EyeIcon />
              Preview
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDownload(file)}>
              <DownloadIcon />
              Download
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onInspect(file)}>
              <InfoIcon />
              Details
            </DropdownMenuItem>

            {file.visibility === "Public" && file.publicUrl && (
              <DropdownMenuItem onClick={() => onCopyPublicUrl(file)}>
                <CopyIcon />
                Copy public link
              </DropdownMenuItem>
            )}

            {canMutate && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onToggleVisibility(file, nextVisibility)}
                >
                  {nextVisibility === "Public" ? <GlobeIcon /> : <LockIcon />}
                  Make {nextVisibility}
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onRequestDelete(file)}
                >
                  <Trash2Icon />
                  Move to Trash
                </DropdownMenuItem>
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
