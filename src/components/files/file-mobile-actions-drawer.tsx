import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  GlobeIcon,
  InfoIcon,
  LockIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import type { FileItemActionsMenuProps } from "@/components/files/file-item-actions-menu"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Separator } from "@/components/ui/separator"

function MobileFileActionRow({
  icon,
  label,
  destructive,
  disabled,
  onClick,
}: Readonly<{
  icon: React.ReactNode
  label: string
  destructive?: boolean
  disabled?: boolean
  onClick: () => void
}>) {
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      onClick={onClick}
      className={
        destructive
          ? "h-11 w-full justify-start gap-3 px-3 text-destructive hover:text-destructive"
          : "h-11 w-full justify-start gap-3 px-3"
      }
    >
      {icon}
      <span>{label}</span>
    </Button>
  )
}

function MobileStandardActions({
  props,
  nextVisibility,
  runAndClose,
}: Readonly<{
  props: FileItemActionsMenuProps
  nextVisibility: VisibilityKey
  runAndClose: (fn: () => void) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const { file } = props
  return (
    <>
      <MobileFileActionRow
        icon={<EyeIcon className="size-4" />}
        label={_filesExtraT("filesExtra.text.kf1fbb2b43d", { defaultValue: "Preview" })}
        onClick={() => runAndClose(() => props.onPreview(file))}
      />
      <MobileFileActionRow
        icon={<DownloadIcon className="size-4" />}
        label={_filesExtraT("filesExtra.text.ka479c9c34e", { defaultValue: "Download" })}
        disabled={props.isDownloading}
        onClick={() => runAndClose(() => props.onDownload(file))}
      />
      <MobileFileActionRow
        icon={<InfoIcon className="size-4" />}
        label={_filesExtraT("filesExtra.text.kdc3decbb93", { defaultValue: "Details" })}
        onClick={() => runAndClose(() => props.onInspect(file))}
      />
      {file.visibility === "Public" && file.publicUrl && (
        <MobileFileActionRow
          icon={<CopyIcon className="size-4" />}
          label={_filesExtraT("filesExtra.text.ka06b066cea", { defaultValue: "Copy public link" })}
          onClick={() => runAndClose(() => props.onCopyPublicUrl(file))}
        />
      )}
      {props.canMutate && (
        <>
          <Separator className="my-1" />
          <MobileFileActionRow
            icon={
              nextVisibility === "Public" ? (
                <GlobeIcon className="size-4" />
              ) : (
                <LockIcon className="size-4" />
              )
            }
            label={_filesExtraT(
              nextVisibility === "Public"
                ? "filesExtra.dynamic.makePublic"
                : "filesExtra.dynamic.makePrivate"
            )}
            disabled={props.isUpdatingVisibility}
            onClick={() => runAndClose(() => props.onToggleVisibility(file, nextVisibility))}
          />
          <MobileFileActionRow
            icon={<Trash2Icon className="size-4" />}
            label={_filesExtraT("filesExtra.text.kdffd3b9a8a", { defaultValue: "Move to Trash" })}
            destructive
            onClick={() => runAndClose(() => props.onRequestDelete(file))}
          />
        </>
      )}
    </>
  )
}

export function MobileFileActionsDrawer({
  props,
  nextVisibility,
  open,
  onOpenChange,
}: Readonly<{
  props: FileItemActionsMenuProps
  nextVisibility: VisibilityKey
  open: boolean
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const { file } = props
  const runAndClose = (fn: () => void) => {
    onOpenChange(false)
    fn()
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
      <DrawerContent onClick={(e) => e.stopPropagation()}>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{file.originalFileName}</DrawerTitle>
          <DrawerDescription>{file.ownerType}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-1 p-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {props.isTrashView ? (
            <>
              <MobileFileActionRow
                icon={<InfoIcon className="size-4" />}
                label={_filesExtraT("filesExtra.text.k79ef39fda2", {
                  defaultValue: "File details",
                })}
                onClick={() => runAndClose(() => props.onInspect(file))}
              />
              <Separator className="my-1" />
              <MobileFileActionRow
                icon={<RotateCcwIcon className="size-4" />}
                label={_filesExtraT("filesExtra.text.k7aabe41366", {
                  defaultValue: "Restore file",
                })}
                disabled={props.isRestoring}
                onClick={() => runAndClose(() => props.onRestore(file))}
              />
            </>
          ) : (
            <MobileStandardActions
              props={props}
              nextVisibility={nextVisibility}
              runAndClose={runAndClose}
            />
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
