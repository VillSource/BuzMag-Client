import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { GlobeIcon, LockIcon, UploadCloudIcon } from "lucide-react"
import { cn } from "cn"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { FILE_CATEGORY_LIST, FILE_INPUT_ACCEPT, formatFileSize } from "@/lib/files/file-categories"

export function UploadVisibilitySwitch({
  visibility,
  disabled,
  onVisibilityChange,
}: Readonly<{
  visibility: VisibilityKey
  disabled: boolean
  onVisibilityChange: (value: VisibilityKey) => void
}>) {
  const { t } = useFilesExtraTranslation()
  const isPublic = visibility === "Public"

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-border">
          {isPublic ? (
            <GlobeIcon className="size-4 text-primary" />
          ) : (
            <LockIcon className="size-4 text-muted-foreground" />
          )}
        </span>
        <div className="min-w-0">
          <Label htmlFor="upload-visibility-switch" className="cursor-pointer text-sm font-medium">
            {t(isPublic ? "filesExtra.dynamic.publicFile" : "filesExtra.dynamic.privateFile")}
          </Label>
          <p className="truncate text-xs text-muted-foreground">
            {t(
              isPublic
                ? "filesExtra.dynamic.publicDescription"
                : "filesExtra.dynamic.privateDescription"
            )}
          </p>
        </div>
      </div>

      <Switch
        id="upload-visibility-switch"
        checked={isPublic}
        disabled={disabled}
        onCheckedChange={(checked) => onVisibilityChange(checked ? "Public" : "Private")}
      />
    </div>
  )
}

export function UploadDropzone({
  disabled,
  onFilesAdded,
}: Readonly<{
  disabled: boolean
  onFilesAdded: (files: FileList | File[]) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = React.useState(false)

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(event) => {
          if (disabled || !event.dataTransfer.types.includes("Files")) {
            return
          }
          event.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDragOver(false)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragOver(false)
          if (!disabled && event.dataTransfer.files.length > 0) {
            onFilesAdded(event.dataTransfer.files)
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-5 text-center transition-colors",
          isDragOver ? "border-primary bg-primary/5" : "border-border bg-muted/25 hover:bg-muted/50"
        )}
      >
        <UploadCloudIcon className="size-7 text-muted-foreground" />
        <div className="text-sm font-medium">
          {_filesExtraT("filesExtra.text.ka6411b39ee", {
            defaultValue: "Choose files or drag and drop",
          })}
        </div>
        <div className="flex flex-wrap justify-center gap-1.5 pt-0.5">
          {FILE_CATEGORY_LIST.map((cat) => (
            <Badge key={cat.key} variant="secondary" className="text-[11px]">
              {cat.label}: ≤ {formatFileSize(cat.maxBytes)}
            </Badge>
          ))}
        </div>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={FILE_INPUT_ACCEPT}
        className="hidden"
        onChange={(event) => {
          if (event.target.files) {
            onFilesAdded(event.target.files)
            event.target.value = ""
          }
        }}
      />
    </>
  )
}
