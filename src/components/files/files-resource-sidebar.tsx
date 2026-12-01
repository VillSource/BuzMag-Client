import {
  CloudIcon,
  FolderOpenIcon,
  Share2Icon,
  Trash2Icon,
} from "lucide-react"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import { FileResourceIcon } from "@/components/files/file-type-visual"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { formatFileSize } from "@/lib/files/file-categories"
import type { StorageSummary } from "@/lib/files/file-view-helpers"

export interface FilesResourceSidebarProps {
  resources: FileOwnerTypeResource[]
  activeViewId?: string
  storageSummary: StorageSummary
  onSelectView: (viewId: string) => void
}

interface SidebarNavItemProps {
  label: string
  description?: string
  isActive: boolean
  count?: number
  icon: React.ReactNode
  onClick: () => void
}

function SidebarNavItem({
  label,
  description,
  isActive,
  count,
  icon,
  onClick,
}: SidebarNavItemProps) {
  return (
    <Item
      variant={isActive ? "muted" : "default"}
      size="sm"
      render={
        <button
          type="button"
          onClick={onClick}
          aria-current={isActive ? "page" : undefined}
          className="w-full text-left hover:bg-accent/60"
        />
      }
    >
      <ItemMedia variant="icon">{icon}</ItemMedia>
      <ItemContent>
        <ItemTitle className="w-full truncate">{label}</ItemTitle>
        {description && (
          <ItemDescription className="line-clamp-1 text-xs">
            {description}
          </ItemDescription>
        )}
      </ItemContent>
      {count !== undefined && count > 0 && (
        <ItemActions>
          <Badge variant={isActive ? "default" : "secondary"}>{count}</Badge>
        </ItemActions>
      )}
    </Item>
  )
}

function StorageSummaryFooter({ summary }: { summary: StorageSummary }) {
  const referenceQuotaBytes = 500 * 1024 * 1024
  const percent = Math.min(
    100,
    Math.round((summary.totalBytes / referenceQuotaBytes) * 100)
  )

  return (
    <div className="shrink-0 border-t bg-muted/20 p-3">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <CloudIcon className="size-3.5" />
          My files loaded
        </span>
        <span className="tabular-nums">
          {formatFileSize(summary.totalBytes)}
        </span>
      </div>
      <Progress value={percent} className="mt-2" />
      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
        <span>{summary.countsByCategory.Image} images</span>
        <span>·</span>
        <span>{summary.countsByCategory.Document} docs</span>
        <span>·</span>
        <span>{summary.countsByCategory.Archive} archives</span>
      </div>
    </div>
  )
}

export function FilesResourceSidebar({
  resources,
  activeViewId,
  storageSummary,
  onSelectView,
}: FilesResourceSidebarProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 items-center justify-between gap-2 p-3">
        <h2 className="text-base font-semibold">Files</h2>
        <Badge variant="outline">{storageSummary.totalCount} items</Badge>
      </div>

      <Separator />

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-4 p-2">
          <section aria-label="File resources">
            <p className="px-2 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Resources
            </p>
            <ItemGroup className="gap-1">
              {resources.map((res) => (
                <SidebarNavItem
                  key={res.ownerType}
                  label={res.label}
                  description={res.description}
                  isActive={activeViewId === res.ownerType}
                  count={storageSummary.countsByOwnerType[res.ownerType]}
                  icon={<FileResourceIcon icon={res.icon} className="size-4" />}
                  onClick={() => onSelectView(res.ownerType)}
                />
              ))}
            </ItemGroup>
          </section>

          <Separator />

          <section aria-label="Workspace views">
            <p className="px-2 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Views
            </p>
            <ItemGroup className="gap-1">
              <SidebarNavItem
                label="All My Files"
                isActive={activeViewId === "all"}
                count={storageSummary.totalCount}
                icon={<FolderOpenIcon className="size-4" />}
                onClick={() => onSelectView("all")}
              />
              <SidebarNavItem
                label="Shared with me"
                isActive={activeViewId === "shared"}
                icon={<Share2Icon className="size-4" />}
                onClick={() => onSelectView("shared")}
              />
              <SidebarNavItem
                label="Trash"
                isActive={activeViewId === "trash"}
                icon={<Trash2Icon className="size-4" />}
                onClick={() => onSelectView("trash")}
              />
            </ItemGroup>
          </section>
        </div>
      </ScrollArea>

      <StorageSummaryFooter summary={storageSummary} />
    </div>
  )
}
