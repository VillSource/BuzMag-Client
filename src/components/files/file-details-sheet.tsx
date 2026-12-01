import type { VisibilityKey } from "@/api/generated/types/Visibility"
import {
  FileDetailsFooter,
  FileDetailsProperties,
  FileDetailsQuickActions,
} from "@/components/files/file-details-sections"
import {
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "@/components/files/file-type-visual"
import { Badge } from "@/components/ui/badge"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useFileMetadataDetailQuery } from "@/hooks/use-files-queries"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize, isImageFile } from "@/lib/files/file-categories"

export interface FileDetailsSheetProps {
  isMobile: boolean
  file: NormalizedFileAsset | null
  isTrashView: boolean
  canMutate: boolean
  isUpdatingVisibility: boolean
  onOpenChange: (open: boolean) => void
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
  onToggleVisibility: (
    file: NormalizedFileAsset,
    nextVisibility: VisibilityKey
  ) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

function FileDetailsScrollBody({
  activeFile,
  isLoading,
  props,
}: {
  activeFile: NormalizedFileAsset
  isLoading: boolean
  props: FileDetailsSheetProps
}) {
  const showImageThumb = Boolean(
    activeFile.publicUrl &&
      isImageFile(activeFile.originalFileName, activeFile.contentType)
  )

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-hidden">
      <div className="flex flex-col gap-4 p-4 pb-6">
        {showImageThumb && activeFile.publicUrl && (
          <div className="overflow-hidden rounded-xl border bg-muted/40">
            <img
              src={activeFile.publicUrl}
              alt={activeFile.originalFileName}
              className="max-h-48 w-full object-contain"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <FileVisibilityBadge visibility={activeFile.visibility} />
          <FileStatusBadge status={activeFile.status} />
          <Badge variant="outline">{activeFile.ownerType}</Badge>
        </div>

        {!props.isTrashView && (
          <FileDetailsQuickActions
            file={activeFile}
            onPreview={props.onPreview}
            onDownload={props.onDownload}
            onCopyPublicUrl={props.onCopyPublicUrl}
          />
        )}

        <Separator />

        <FileDetailsProperties file={activeFile} isLoading={isLoading} />
      </div>
    </ScrollArea>
  )
}

function FileDetailsBody({
  file,
  variant,
  props,
}: {
  file: NormalizedFileAsset
  variant: "sheet" | "drawer"
  props: FileDetailsSheetProps
}) {
  const detailQuery = useFileMetadataDetailQuery(file.id)
  const activeFile = detailQuery.data ?? file
  const subtitle = `${activeFile.category ?? "File"} · ${formatFileSize(activeFile.sizeBytes)}`

  return (
    <>
      {variant === "drawer" ? (
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <div className="flex items-center gap-2.5">
            <FileTypeIcon
              fileName={activeFile.originalFileName}
              category={activeFile.category}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <DrawerTitle className="truncate">
                {activeFile.originalFileName}
              </DrawerTitle>
              <DrawerDescription>{subtitle}</DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
      ) : (
        <SheetHeader className="border-b">
          <div className="flex items-center gap-2.5 pr-6">
            <FileTypeIcon
              fileName={activeFile.originalFileName}
              category={activeFile.category}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate">
                {activeFile.originalFileName}
              </SheetTitle>
              <SheetDescription>{subtitle}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
      )}

      <FileDetailsScrollBody
        activeFile={activeFile}
        isLoading={detailQuery.isLoading}
        props={props}
      />

      <FileDetailsFooter
        file={activeFile}
        isTrashView={props.isTrashView}
        canMutate={props.canMutate}
        isUpdatingVisibility={props.isUpdatingVisibility}
        variant={variant}
        onToggleVisibility={props.onToggleVisibility}
        onRequestDelete={props.onRequestDelete}
        onRestore={props.onRestore}
      />
    </>
  )
}

export function FileDetailsSheet(props: FileDetailsSheetProps) {
  if (props.isMobile) {
    return (
      <Drawer
        open={Boolean(props.file)}
        onOpenChange={props.onOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="h-[82dvh] [--drawer-content-height:82dvh] data-[swipe-axis=y]:[--drawer-content-max-height:85dvh]">
          {props.file ? (
            <FileDetailsBody file={props.file} variant="drawer" props={props} />
          ) : null}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={Boolean(props.file)} onOpenChange={props.onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-hidden sm:max-w-md"
      >
        {props.file ? (
          <FileDetailsBody file={props.file} variant="sheet" props={props} />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
