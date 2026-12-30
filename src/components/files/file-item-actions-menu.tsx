import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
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
import { MobileFileActionsDrawer } from "@/components/files/file-mobile-actions-drawer"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useIsMobile } from "@/hooks/use-mobile"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export interface FileItemActionsMenuProps {
  file: NormalizedFileAsset
  isTrashView: boolean
  canMutate: boolean
  isDownloading?: boolean
  isRestoring?: boolean
  isUpdatingVisibility?: boolean
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onInspect: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
  onToggleVisibility: (file: NormalizedFileAsset, nextVisibility: VisibilityKey) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

function DesktopFileMenuItems(
  props: Readonly<FileItemActionsMenuProps & { nextVisibility: VisibilityKey }>
) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const { file, nextVisibility } = props
  if (props.isTrashView) {
    return (
      <>
        <DropdownMenuItem onClick={() => props.onInspect(file)}>
          <InfoIcon />
          {_filesExtraT("filesExtra.text.k79ef39fda2", { defaultValue: "File details" })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={props.isRestoring} onClick={() => props.onRestore(file)}>
          <RotateCcwIcon />
          {_filesExtraT("filesExtra.text.k7aabe41366", { defaultValue: "Restore file" })}
        </DropdownMenuItem>
      </>
    )
  }

  return (
    <>
      <DropdownMenuItem onClick={() => props.onPreview(file)}>
        <EyeIcon />
        {_filesExtraT("filesExtra.text.kf1fbb2b43d", { defaultValue: "Preview" })}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={props.isDownloading} onClick={() => props.onDownload(file)}>
        <DownloadIcon />
        {_filesExtraT("filesExtra.text.ka479c9c34e", { defaultValue: "Download" })}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => props.onInspect(file)}>
        <InfoIcon />
        {_filesExtraT("filesExtra.text.kdc3decbb93", { defaultValue: "Details" })}
      </DropdownMenuItem>
      {file.visibility === "Public" && file.publicUrl && (
        <DropdownMenuItem onClick={() => props.onCopyPublicUrl(file)}>
          <CopyIcon />
          {_filesExtraT("filesExtra.text.ka06b066cea", { defaultValue: "Copy public link" })}
        </DropdownMenuItem>
      )}
      {props.canMutate && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={props.isUpdatingVisibility}
            onClick={() => props.onToggleVisibility(file, nextVisibility)}
          >
            {nextVisibility === "Public" ? <GlobeIcon /> : <LockIcon />}
            {_filesExtraT(
              nextVisibility === "Public"
                ? "filesExtra.dynamic.makePublic"
                : "filesExtra.dynamic.makePrivate"
            )}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => props.onRequestDelete(file)}>
            <Trash2Icon />
            {_filesExtraT("filesExtra.text.kdffd3b9a8a", { defaultValue: "Move to Trash" })}
          </DropdownMenuItem>
        </>
      )}
    </>
  )
}

export function FileItemActionsMenu(props: Readonly<FileItemActionsMenuProps>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const isMobile = useIsMobile()
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const { file } = props
  const nextVisibility: VisibilityKey = file.visibility === "Public" ? "Private" : "Public"

  if (isMobile) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={_filesExtraT("filesExtra.dynamic.actionsFor", {
            name: file.originalFileName,
          })}
          onClick={(event) => {
            event.stopPropagation()
            setDrawerOpen(true)
          }}
        >
          <MoreVerticalIcon className="size-4" />
        </Button>
        <MobileFileActionsDrawer
          props={props}
          nextVisibility={nextVisibility}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
        />
      </>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={_filesExtraT("filesExtra.dynamic.actionsFor", {
              name: file.originalFileName,
            })}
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
        <DesktopFileMenuItems {...props} nextVisibility={nextVisibility} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
