import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import { UploadDropzone, UploadVisibilitySwitch } from "@/components/files/file-upload-controls"
import { FileUploadQueueItem } from "@/components/files/file-upload-queue-item"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useFileUploadQueue } from "@/hooks/use-file-upload-queue"

export interface FileUploadDialogProps {
  isMobile: boolean
  open: boolean
  resources: FileOwnerTypeResource[]
  defaultOwnerType: string
  ownerId: string | null
  initialFiles?: File[]
  onOpenChange: (open: boolean) => void
  onUploadComplete?: (ownerType: string) => void
}

function UploadHeader({ variant }: Readonly<{ variant: "dialog" | "drawer" }>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const description = _filesExtraT("filesExtra.dynamic.uploadDescription")
  if (variant === "drawer") {
    return (
      <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
        <DrawerTitle>
          {_filesExtraT("filesExtra.text.k41aca16f90", { defaultValue: "Upload files" })}
        </DrawerTitle>
        <DrawerDescription>{description}</DrawerDescription>
      </DrawerHeader>
    )
  }
  return (
    <DialogHeader>
      <DialogTitle>
        {_filesExtraT("filesExtra.text.k41aca16f90", { defaultValue: "Upload files" })}
      </DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </DialogHeader>
  )
}

function UploadFooter({
  variant,
  isUploading,
  readyCount,
  onClose,
  onCancelUpload,
}: Readonly<{
  variant: "dialog" | "drawer"
  isUploading: boolean
  readyCount: number
  onClose: () => void
  onCancelUpload: () => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const buttons = (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={isUploading ? onCancelUpload : onClose}
        className={variant === "drawer" ? "flex-1" : undefined}
      >
        {_filesExtraT(
          isUploading ? "filesExtra.dynamic.cancelUpload" : "filesExtra.dynamic.cancel"
        )}
      </Button>
      <Button
        type="submit"
        disabled={isUploading || readyCount === 0}
        className={variant === "drawer" ? "flex-1" : undefined}
      >
        {isUploading && <Spinner className="size-3.5" />}
        {_filesExtraT("filesExtra.text.k8bdf057f91", { defaultValue: "Upload" })}
        {readyCount > 0 ? ` (${readyCount})` : ""}
      </Button>
    </>
  )

  if (variant === "drawer") {
    return (
      <DrawerFooter className="shrink-0 flex-row gap-2 border-t bg-popover pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {buttons}
      </DrawerFooter>
    )
  }

  return <DialogFooter>{buttons}</DialogFooter>
}

function FileUploadBody({
  variant,
  resources,
  defaultOwnerType,
  ownerId,
  initialFiles,
  onClose,
  onBusyChange,
  onUploadComplete,
}: Readonly<{
  variant: "dialog" | "drawer"
  resources: FileOwnerTypeResource[]
  defaultOwnerType: string
  ownerId: string | null
  initialFiles?: File[]
  onClose: () => void
  onBusyChange: (busy: boolean) => void
  onUploadComplete?: (ownerType: string) => void
}>) {
  const upload = useFileUploadQueue({
    resources,
    defaultOwnerType,
    ownerId,
    initialFiles,
    onAllUploaded: onClose,
    onUploadComplete,
  })

  React.useEffect(() => {
    onBusyChange(upload.isUploading)
  }, [onBusyChange, upload.isUploading])

  const content = (
    <div className="flex min-w-0 flex-col gap-4">
      <UploadVisibilitySwitch
        visibility={upload.visibility}
        disabled={upload.isUploading}
        onVisibilityChange={upload.setVisibility}
      />

      <UploadDropzone disabled={upload.isUploading} onFilesAdded={upload.appendFiles} />

      {upload.queue.length > 0 && (
        <div
          className={
            variant === "drawer"
              ? "flex min-w-0 flex-col gap-2"
              : "flex max-h-52 min-w-0 flex-col gap-2 overflow-y-auto pr-1"
          }
        >
          {upload.queue.map((entry) => (
            <FileUploadQueueItem
              key={entry.id}
              entry={entry}
              disabled={upload.isUploading}
              onRemove={upload.removeEntry}
            />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <form
      className={
        variant === "drawer" ? "flex min-h-0 flex-1 flex-col" : "flex min-w-0 flex-col gap-4"
      }
      onSubmit={(event) => {
        event.preventDefault()
        void upload.handleUploadAll()
      }}
    >
      <UploadHeader variant={variant} />

      {variant === "drawer" ? (
        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <div className="p-4 pb-6">{content}</div>
        </ScrollArea>
      ) : (
        content
      )}

      <UploadFooter
        variant={variant}
        isUploading={upload.isUploading}
        readyCount={upload.readyCount}
        onClose={onClose}
        onCancelUpload={upload.handleCancelUpload}
      />
    </form>
  )
}

export function FileUploadDialog(props: Readonly<FileUploadDialogProps>) {
  const [isBusy, setIsBusy] = React.useState(false)
  const handleOpenChange = (nextOpen: boolean) => {
    if (!isBusy) {
      props.onOpenChange(nextOpen)
    }
  }

  const body = props.open ? (
    <FileUploadBody
      variant={props.isMobile ? "drawer" : "dialog"}
      resources={props.resources}
      defaultOwnerType={props.defaultOwnerType}
      ownerId={props.ownerId}
      initialFiles={props.initialFiles}
      onClose={() => props.onOpenChange(false)}
      onBusyChange={setIsBusy}
      onUploadComplete={props.onUploadComplete}
    />
  ) : null

  if (props.isMobile) {
    return (
      <Drawer
        open={props.open}
        onOpenChange={handleOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="h-[82dvh] [--drawer-content-height:82dvh] data-[swipe-axis=y]:[--drawer-content-max-height:85dvh]">
          {body}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={props.open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={!isBusy} className="sm:max-w-xl">
        {body}
      </DialogContent>
    </Dialog>
  )
}
