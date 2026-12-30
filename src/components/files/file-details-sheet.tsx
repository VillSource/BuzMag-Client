import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import {
  FileDetailsFooter,
  FileDetailsProperties,
  FileDetailsQuickActions,
} from "@/components/files/file-details-sections"
import { FileThumbnail } from "@/components/files/file-thumbnail"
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
import { formatFileSize } from "@/lib/files/file-categories"

export interface FileDetailsSheetProps {
  isMobile: boolean
  file: NormalizedFileAsset | null
  isTrashView: boolean
  canMutate: boolean
  isUpdatingVisibility: boolean
  isDownloading?: boolean
  isRestoring?: boolean
  onOpenChange: (open: boolean) => void
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
  onToggleVisibility: (file: NormalizedFileAsset, nextVisibility: VisibilityKey) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

type FileDetailsBodyProps = Omit<FileDetailsSheetProps, "isMobile" | "file" | "onOpenChange"> & {
  file: NormalizedFileAsset
  variant: "sheet" | "drawer"
}

function FileDetailsScrollBody({
  activeFile,
  isTrash,
  isDownloading,
  onPreview,
  onDownload,
  onCopyPublicUrl,
}: Readonly<
  Pick<FileDetailsSheetProps, "isDownloading" | "onPreview" | "onDownload" | "onCopyPublicUrl"> & {
    activeFile: NormalizedFileAsset
    isTrash: boolean
  }
>) {
  return (
    <ScrollArea className="min-h-0 flex-1 overflow-hidden">
      <div className="flex flex-col gap-4 p-4 pb-6">
        <FileThumbnail file={activeFile} variant="banner" isTrashView={isTrash} />

        <div className="flex flex-wrap items-center gap-2">
          <FileVisibilityBadge visibility={activeFile.visibility} />
          <FileStatusBadge status={activeFile.status} />
          <Badge variant="outline">{activeFile.ownerType}</Badge>
        </div>

        {!isTrash && (
          <FileDetailsQuickActions
            file={activeFile}
            isDownloading={isDownloading}
            onPreview={onPreview}
            onDownload={onDownload}
            onCopyPublicUrl={onCopyPublicUrl}
          />
        )}

        <Separator />

        <FileDetailsProperties file={activeFile} isLoading={false} />
      </div>
    </ScrollArea>
  )
}

function FileDetailsBody(props: Readonly<FileDetailsBodyProps>) {
  const { t } = useTranslation()
  const { file, variant } = props
  const detailQuery = useFileMetadataDetailQuery(file.id)
  const activeFile = detailQuery.data ?? file
  const isTrash = props.isTrashView || Boolean(activeFile.deletedOnUtc)
  const category = activeFile.category
    ? t(`filesExtra.dynamic.category.${activeFile.category}`, { defaultValue: activeFile.category })
    : t("filesExtra.dynamic.file")
  const subtitle = `${category} · ${formatFileSize(activeFile.sizeBytes)}`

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
              <DrawerTitle className="truncate">{activeFile.originalFileName}</DrawerTitle>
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
              <SheetTitle className="truncate">{activeFile.originalFileName}</SheetTitle>
              <SheetDescription>{subtitle}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
      )}

      <FileDetailsScrollBody
        activeFile={activeFile}
        isTrash={isTrash}
        isDownloading={props.isDownloading}
        onPreview={props.onPreview}
        onDownload={props.onDownload}
        onCopyPublicUrl={props.onCopyPublicUrl}
      />

      <FileDetailsFooter
        file={activeFile}
        isTrashView={isTrash}
        canMutate={props.canMutate}
        isUpdatingVisibility={props.isUpdatingVisibility}
        isRestoring={props.isRestoring}
        variant={variant}
        onToggleVisibility={props.onToggleVisibility}
        onRequestDelete={props.onRequestDelete}
        onRestore={props.onRestore}
      />
    </>
  )
}

export function FileDetailsSheet({
  isMobile,
  file,
  onOpenChange,
  ...bodyProps
}: Readonly<FileDetailsSheetProps>) {
  if (isMobile) {
    return (
      <Drawer
        open={Boolean(file)}
        onOpenChange={onOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="h-[82dvh] [--drawer-content-height:82dvh] data-[swipe-axis=y]:[--drawer-content-max-height:85dvh]">
          {file ? <FileDetailsBody file={file} variant="drawer" {...bodyProps} /> : null}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={Boolean(file)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-hidden sm:max-w-md">
        {file ? <FileDetailsBody file={file} variant="sheet" {...bodyProps} /> : null}
      </SheetContent>
    </Sheet>
  )
}
