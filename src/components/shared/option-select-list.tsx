import * as React from "react"
import { useTranslation } from "react-i18next"
import { cn } from "cn"
import { CheckIcon, Loader2Icon, RefreshCwIcon, SearchIcon, XIcon } from "lucide-react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useElementVisibility } from "@/hooks/use-element-visibility"

export interface OptionSelectListProps {
  options: UnifiedOptionItemDto[]
  selectedValues: Set<string>
  multiple?: boolean
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  emptyMessage?: string
  isLoading?: boolean
  isFetching?: boolean
  isError?: boolean
  onRetry?: () => void
  hasMore?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
  totalCount?: number
  onSelect: (item: UnifiedOptionItemDto) => void
  renderOptionPrefix?: (item: UnifiedOptionItemDto) => React.ReactNode
  listClassName?: string
}

function OptionCheckIndicator({
  selected,
  multiple,
}: Readonly<{ selected: boolean; multiple: boolean }>) {
  return (
    <span
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border",
        multiple ? "border-input" : "border-transparent",
        selected && multiple && "border-primary bg-primary text-primary-foreground",
        selected && !multiple && "text-primary"
      )}
    >
      {selected && <CheckIcon className="size-3.5" />}
    </span>
  )
}

function OptionRow({
  item,
  selected,
  multiple,
  prefix,
  onSelect,
}: Readonly<{
  item: UnifiedOptionItemDto
  selected: boolean
  multiple: boolean
  prefix?: React.ReactNode
  onSelect: (item: UnifiedOptionItemDto) => void
}>) {
  return (
    <button
      type="button"
      disabled={item.disable}
      onClick={() => onSelect(item)}
      className={cn(
        "flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
        "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-none",
        selected && "bg-accent/60 font-medium",
        item.disable && "pointer-events-none opacity-50"
      )}
    >
      <OptionCheckIndicator selected={selected} multiple={multiple} />
      {prefix && <span className="mt-0.5 flex shrink-0 items-center">{prefix}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{item.label}</span>
        {item.description && (
          <span className="truncate text-xs text-muted-foreground">{item.description}</span>
        )}
      </span>
    </button>
  )
}

function LoadMoreSentinel({
  hasMore,
  isLoadingMore,
  onLoadMore,
}: Readonly<{
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore?: () => void
}>) {
  const { t } = useTranslation()
  const { ref, isVisible } = useElementVisibility<HTMLDivElement>()

  React.useEffect(() => {
    if (isVisible && hasMore && !isLoadingMore && onLoadMore) {
      onLoadMore()
    }
  }, [hasMore, isLoadingMore, isVisible, onLoadMore])

  if (!hasMore) {
    return null
  }

  return (
    <div ref={ref} className="flex justify-center py-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isLoadingMore}
        onClick={onLoadMore}
        className="h-7 text-xs text-muted-foreground"
      >
        {isLoadingMore ? (
          <>
            <Loader2Icon className="size-3.5 animate-spin" />
            {t("sharedUi.optionSelect.loadingMore")}
          </>
        ) : (
          t("sharedUi.optionSelect.loadMore")
        )}
      </Button>
    </div>
  )
}

type OptionSelectListBodyProps = Omit<
  OptionSelectListProps,
  | "searchValue"
  | "onSearchChange"
  | "searchPlaceholder"
  | "isFetching"
  | "totalCount"
  | "listClassName"
>

function OptionSelectListBody(props: Readonly<OptionSelectListBodyProps>) {
  const { t } = useTranslation()
  if (props.isError) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center text-xs text-muted-foreground">
        <span>{t("sharedUi.optionSelect.loadFailed")}</span>
        {props.onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={props.onRetry}>
            <RefreshCwIcon className="size-3.5" />
            {t("sharedUi.optionSelect.retry")}
          </Button>
        )}
      </div>
    )
  }

  if (props.isLoading && props.options.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        {t("sharedUi.optionSelect.loading")}
      </div>
    )
  }

  if (props.options.length === 0) {
    return (
      <div className="py-6 text-center text-xs text-muted-foreground">
        {props.emptyMessage ?? t("sharedUi.optionSelect.empty")}
      </div>
    )
  }

  return (
    <>
      {props.options.map((item) => (
        <OptionRow
          key={item.value}
          item={item}
          selected={props.selectedValues.has(item.value)}
          multiple={Boolean(props.multiple)}
          prefix={props.renderOptionPrefix?.(item)}
          onSelect={props.onSelect}
        />
      ))}
      <LoadMoreSentinel
        hasMore={Boolean(props.hasMore)}
        isLoadingMore={Boolean(props.isLoadingMore)}
        onLoadMore={props.onLoadMore}
      />
    </>
  )
}

function SearchHeader({
  searchValue,
  onSearchChange,
  placeholder,
  showSpinner,
}: Readonly<{
  searchValue: string
  onSearchChange: (v: string) => void
  placeholder: string
  showSpinner: boolean
}>) {
  const { t } = useTranslation()
  return (
    <div className="relative border-b p-2">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={searchValue}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 pr-8 pl-7 text-sm"
        autoFocus
      />
      {showSpinner && (
        <Loader2Icon className="pointer-events-none absolute top-1/2 right-4.5 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}
      {!showSpinner && searchValue && (
        <button
          type="button"
          aria-label={t("sharedUi.optionSelect.clearSearch")}
          onClick={() => onSearchChange("")}
          className="absolute top-1/2 right-4 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export function OptionSelectList({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  isFetching,
  totalCount,
  listClassName,
  ...bodyProps
}: Readonly<OptionSelectListProps>) {
  const { t } = useTranslation()
  const showSpinner = Boolean(bodyProps.isLoading || (isFetching && !bodyProps.isLoadingMore))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SearchHeader
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        placeholder={searchPlaceholder ?? t("sharedUi.optionSelect.searchPlaceholder")}
        showSpinner={showSpinner}
      />

      <div className={cn("min-h-0 flex-1 overflow-y-auto p-1", listClassName ?? "max-h-64")}>
        <OptionSelectListBody {...bodyProps} />
      </div>

      {typeof totalCount === "number" && bodyProps.options.length > 0 && (
        <div className="border-t px-2.5 py-1.5 text-[11px] text-muted-foreground tabular-nums">
          {t("sharedUi.optionSelect.showingCount", {
            shown: bodyProps.options.length,
            total: totalCount,
          })}
        </div>
      )}
    </div>
  )
}
