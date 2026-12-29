import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  ArrowLeftIcon,
  LayoutGridIcon,
  LayoutListIcon,
  RefreshCwIcon,
  SearchIcon,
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
import type {
  FilesCategoryFilter,
  FilesSortKey,
  FilesViewMode,
  FilesVisibilityFilter,
  ResolvedFilesView,
} from "@/lib/files/file-view-helpers"

export interface FilesMobileHeaderProps {
  activeView: ResolvedFilesView
  visibleCount: number
  search: string
  category: FilesCategoryFilter
  visibility: FilesVisibilityFilter
  sort: FilesSortKey
  viewMode: FilesViewMode
  isFetching: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onCategoryChange: (value: FilesCategoryFilter) => void
  onVisibilityChange: (value: FilesVisibilityFilter) => void
  onSortChange: (value: FilesSortKey) => void
  onViewModeChange: (value: FilesViewMode) => void
  onRefresh: () => void
}

const CATEGORY_OPTIONS: readonly { value: FilesCategoryFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "Image", label: "Images" },
  { value: "Document", label: "Docs" },
  { value: "Archive", label: "Archives" },
]

const VISIBILITY_OPTIONS: readonly { value: FilesVisibilityFilter; label: string }[] = [
  { value: "all", label: "Visibility" },
  { value: "Public", label: "Public" },
  { value: "Private", label: "Private" },
]

const SORT_OPTIONS: readonly { value: FilesSortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "size-desc", label: "Largest" },
]

function CompactSelect<T extends string>({
  value,
  ariaLabel,
  options,
  onChange,
}: Readonly<{
  value: T
  ariaLabel: string
  options: readonly { value: T; label: string }[]
  onChange: (next: T) => void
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
      <SelectTrigger size="sm" aria-label={ariaLabel} className="h-7 text-xs">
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

function MobileHeaderTopRow(
  props: Readonly<
    Pick<
      FilesMobileHeaderProps,
      | "activeView"
      | "visibleCount"
      | "viewMode"
      | "isFetching"
      | "onBack"
      | "onViewModeChange"
      | "onRefresh"
    >
  >
) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={props.onBack}
          aria-label={t("files.backResources")}
          className="-ml-1.5 shrink-0"
        >
          <ArrowLeftIcon className="size-4" />
        </Button>
        <h1 className="truncate text-sm font-semibold">{props.activeView.title}</h1>
        <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
          {props.visibleCount}
        </Badge>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="icon-xs"
          variant="ghost"
          disabled={props.isFetching}
          onClick={props.onRefresh}
          aria-label={t("files.refreshFiles")}
        >
          <RefreshCwIcon className={props.isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
        </Button>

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
          <ToggleGroupItem value="list" aria-label={t("files.listView")} className="h-7 px-2">
            <LayoutListIcon className="size-3.5" />
          </ToggleGroupItem>
          <ToggleGroupItem value="grid" aria-label={t("files.gridView")} className="h-7 px-2">
            <LayoutGridIcon className="size-3.5" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  )
}

export function FilesMobileHeader(props: Readonly<FilesMobileHeaderProps>) {
  const { t } = useTranslation()
  return (
    <div className="mb-3 flex flex-col gap-2">
      <MobileHeaderTopRow
        activeView={props.activeView}
        visibleCount={props.visibleCount}
        viewMode={props.viewMode}
        isFetching={props.isFetching}
        onBack={props.onBack}
        onViewModeChange={props.onViewModeChange}
        onRefresh={props.onRefresh}
      />

      <InputGroup className="h-8 bg-background">
        <InputGroupAddon>
          <SearchIcon className="size-3.5" />
        </InputGroupAddon>
        <InputGroupInput
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder={t("files.searchIn", { title: props.activeView.title })}
          aria-label={t("files.searchFiles")}
          className="text-xs"
        />
        {props.search.length > 0 && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={t("files.clearSearch")}
              onClick={() => props.onSearchChange("")}
            >
              <XIcon className="size-3" />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      <div className="flex flex-wrap items-center gap-1.5">
        <CompactSelect
          value={props.category}
          ariaLabel={t("files.filterCategory")}
          options={CATEGORY_OPTIONS.map((opt) => ({
            value: opt.value,
            label: t(`files.category.${opt.value}`),
          }))}
          onChange={props.onCategoryChange}
        />
        {props.activeView.canFilterVisibility && (
          <CompactSelect
            value={props.visibility}
            ariaLabel={t("files.filterVisibility")}
            options={VISIBILITY_OPTIONS.map((opt) => ({
              value: opt.value,
              label: t(`files.visibility.${opt.value}`),
            }))}
            onChange={props.onVisibilityChange}
          />
        )}
        <CompactSelect
          value={props.sort}
          ariaLabel={t("files.sortFiles")}
          options={SORT_OPTIONS.map((opt) => ({
            value: opt.value,
            label: t(`files.sort.${opt.value}`),
          }))}
          onChange={props.onSortChange}
        />
      </div>
    </div>
  )
}
