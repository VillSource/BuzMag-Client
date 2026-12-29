import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  FileArchiveIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  GlobeIcon,
  HardDriveIcon,
  ImageIcon,
  LockIcon,
  MessageSquareIcon,
  PresentationIcon,
  ShieldAlertIcon,
  ClockIcon,
  UserCircleIcon,
} from "lucide-react"
import { cn } from "cn"
import type { FileResourceIconKey } from "@/adapters/file-owner-type-adapter"
import type { FileAssetStatusKey } from "@/api/generated/types/FileAssetStatus"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { Badge } from "@/components/ui/badge"
import { getFileExtension, type FileCategoryKey } from "@/lib/files/file-categories"

export function FileResourceIcon({
  icon,
  className,
}: Readonly<{
  icon: FileResourceIconKey
  className?: string
}>) {
  if (icon === "hard-drive") {
    return <HardDriveIcon className={className} />
  }
  if (icon === "message-square") {
    return <MessageSquareIcon className={className} />
  }
  if (icon === "user-circle") {
    return <UserCircleIcon className={className} />
  }
  return <FolderIcon className={className} />
}

interface VisualSpec {
  icon: typeof FileIcon
  containerClass: string
  iconClass: string
}

function resolveFileVisual(fileName: string, category: FileCategoryKey | null): VisualSpec {
  const ext = getFileExtension(fileName)
  if (category === "Image") {
    return {
      icon: ImageIcon,
      containerClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
      iconClass: "text-sky-600 dark:text-sky-400",
    }
  }
  if (category === "Archive") {
    return {
      icon: FileArchiveIcon,
      containerClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
      iconClass: "text-amber-600 dark:text-amber-400",
    }
  }
  if (ext === ".xlsx" || ext === ".csv") {
    return {
      icon: FileSpreadsheetIcon,
      containerClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
      iconClass: "text-emerald-600 dark:text-emerald-400",
    }
  }
  if (ext === ".pptx") {
    return {
      icon: PresentationIcon,
      containerClass: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
      iconClass: "text-orange-600 dark:text-orange-400",
    }
  }
  if (ext === ".pdf") {
    return {
      icon: FileTextIcon,
      containerClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
      iconClass: "text-rose-600 dark:text-rose-400",
    }
  }
  if (category === "Document") {
    return {
      icon: FileTextIcon,
      containerClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
      iconClass: "text-indigo-600 dark:text-indigo-400",
    }
  }
  return {
    icon: FileIcon,
    containerClass: "bg-muted text-muted-foreground",
    iconClass: "text-muted-foreground",
  }
}

export function FileTypeIcon({
  fileName,
  category,
  size = "sm",
  className,
}: Readonly<{
  fileName: string
  category: FileCategoryKey | null
  size?: "sm" | "md" | "lg"
  className?: string
}>) {
  const spec = resolveFileVisual(fileName, category)
  const Icon = spec.icon
  const sizeClasses = {
    lg: "size-12 rounded-xl",
    md: "size-9 rounded-lg",
    sm: "size-7 rounded-md",
  } as const
  const iconSizeClasses = {
    lg: "size-6",
    md: "size-4.5",
    sm: "size-4",
  } as const
  const sizeClass = sizeClasses[size]
  const iconSizeClass = iconSizeClasses[size]

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        sizeClass,
        spec.containerClass,
        className
      )}
    >
      <Icon className={cn(iconSizeClass, spec.iconClass)} />
    </span>
  )
}

export function FileVisibilityBadge({
  visibility,
}: Readonly<{
  visibility: VisibilityKey
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  if (visibility === "Public") {
    return (
      <Badge variant="secondary" className="gap-1">
        <GlobeIcon className="size-3" />
        {_filesExtraT("filesExtra.text.kdc5eb704bb", { defaultValue: "Public" })}
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <LockIcon className="size-3" />
      {_filesExtraT("filesExtra.text.k237dfa0a21", { defaultValue: "Private" })}
    </Badge>
  )
}

export function FileStatusBadge({ status }: Readonly<{ status: FileAssetStatusKey }>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  if (status === "Available") {
    return null
  }
  if (status === "Quarantined") {
    return (
      <Badge variant="destructive" className="gap-1">
        <ShieldAlertIcon className="size-3" />
        {_filesExtraT("filesExtra.text.k15f4df9f56", { defaultValue: "Quarantined" })}
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="gap-1">
      <ClockIcon className="size-3" />
      {_filesExtraT("filesExtra.text.k96f608c16c", { defaultValue: "Pending" })}
    </Badge>
  )
}
