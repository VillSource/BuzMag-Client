import {
  LayoutGridIcon,
  LayoutListIcon,
  PanelLeftIcon,
  RefreshCwIcon,
  SearchIcon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type {
  FilesCategoryFilter,
  FilesSortKey,
  FilesViewMode,
  FilesVisibilityFilter,
  ResolvedFilesView,
} from "@/lib/files/file-view-helpers"

export interface FilesToolbarProps {
  activeView: ResolvedFilesView
  visibleCount: number
  search: string
  category: FilesCategoryFilter
  visibility: FilesVisibilityFilter
  sort: FilesSortKey
  viewMode: FilesViewMode
  isFetching: boolean
  showMobileMenuButton: boolean
  onOpenMobileSidebar: () => void
  onSearchChange: (value: string) => void
  onCategoryChange: (value: FilesCategoryFilter) => void
  onVisibilityChange: (value: FilesVisibilityFilter) => void
  onSortChange: (value: FilesSortKey) => void
  onViewModeChange: (value: FilesViewMode) => void
  onRefresh: () => void
  onOpenUpload: () => void
}

const CATEGORY_OPTIONS: readonly { value: FilesCategoryFilter; label: string }[] = [
  { value: "all", label: "All types" }, { value: "Image", label: "Images" },
  { value: "Document", label: "Documents" }, { value: "Archive", label: "Archives" },
]

const VISIBILITY_OPTIONS: readonly { value: FilesVisibilityFilter; label: string }[] = [
  { value: "all", label: "All visibility" }, { value: "Public", label: "Public" }, { value: "Private", label: "Private" },
]

const SORT_OPTIONS: readonly { value: FilesSortKey; label: string }[] = [
  { value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name (A–Z)" }, { value: "size-desc", label: "Largest first" },
]

function ToolbarSelect<T extends string>({
  value, ariaLabel, options, onChange,
}: Readonly<{
  value: T; ariaLabel: string; options: readonly { value: T; label: string }[]; onChange: (next: T) => void
}>) {
  const currentLabel = options.find((opt) => opt.value === value)?.label ?? value

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (next) {
          onChange(next as T)
        }
      }}
    >
      <SelectTrigger size="sm" aria-label={ariaLabel}>
        <SelectValue>{currentLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type FilesToolbarHeaderProps = Pick<
  FilesToolbarProps,
  "activeView" | "visibleCount" | "viewMode" | "isFetching" | "showMobileMenuButton" | "onOpenMobileSidebar" | "onViewModeChange" | "onRefresh" | "onOpenUpload"
>

function FilesToolbarHeader(props: Readonly<FilesToolbarHeaderProps>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {props.showMobileMenuButton && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={props.onOpenMobileSidebar}
            aria-label="Open file resources"
          >
            <PanelLeftIcon className="size-4" />
          </Button>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-semibold">
              {props.activeView.title}
            </h1>
            {props.activeView.ownerType && (
              <Badge variant="outline" className="hidden sm:inline-flex">
                {props.activeView.ownerType}
              </Badge>
            )}
            <Badge variant="secondary">{props.visibleCount}</Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {props.activeView.description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {props.activeView.canUpload && (
          <Button
            size="sm"
            variant="outline"
            onClick={props.onOpenUpload}
            className="gap-1.5"
          >
            <UploadIcon className="size-3.5" />
            <span className="hidden sm:inline">Upload</span>
          </Button>
        )}

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={props.isFetching}
                onClick={props.onRefresh}
                aria-label="Refresh files"
              />
            }
          >
            <RefreshCwIcon
              className={props.isFetching ? "size-4 animate-spin" : "size-4"}
            />
          </TooltipTrigger>
          <TooltipContent>Refresh</TooltipContent>
        </Tooltip>

        <ToggleGroup
          variant="outline"
          size="sm"
          spacing={0}
          value={[props.viewMode]}
          onValueChange={(next) => {
            const selected = next[0]
            if (selected === "list" || selected === "grid") {
              props.onViewModeChange(selected)
            }
          }}
        >
          <ToggleGroupItem value="list" aria-label="List view">
            <LayoutListIcon className="size-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="grid" aria-label="Grid view">
            <LayoutGridIcon className="size-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  )
}

export function FilesToolbar(props: Readonly<FilesToolbarProps>) {
  return (
    <div className="flex shrink-0 flex-col gap-3 border-b bg-background px-4 py-3">
      <FilesToolbarHeader
        activeView={props.activeView} visibleCount={props.visibleCount} viewMode={props.viewMode}
        isFetching={props.isFetching} showMobileMenuButton={props.showMobileMenuButton}
        onOpenMobileSidebar={props.onOpenMobileSidebar} onViewModeChange={props.onViewModeChange}
        onRefresh={props.onRefresh} onOpenUpload={props.onOpenUpload}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[200px] flex-1">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              value={props.search}
              onChange={(event) => props.onSearchChange(event.target.value)}
              placeholder={`Search in ${props.activeView.title}...`}
              aria-label="Search files"
            />
            {props.search.length > 0 && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Clear search"
                  onClick={() => props.onSearchChange("")}
                >
                  <XIcon className="size-3.5" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ToolbarSelect
            value={props.category}
            ariaLabel="Filter by category"
            options={CATEGORY_OPTIONS}
            onChange={props.onCategoryChange}
          />
          {props.activeView.canFilterVisibility && (
            <ToolbarSelect
              value={props.visibility}
              ariaLabel="Filter by visibility"
              options={VISIBILITY_OPTIONS}
              onChange={props.onVisibilityChange}
            />
          )}
          <ToolbarSelect
            value={props.sort}
            ariaLabel="Sort files"
            options={SORT_OPTIONS}
            onChange={props.onSortChange}
          />
        </div>
      </div>
    </div>
  )
}
