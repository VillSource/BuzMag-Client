import * as React from "react"
import { useTranslation } from "react-i18next"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OptionSelectList } from "@/components/shared/option-select-list"
import { OptionSelectTrigger } from "@/components/shared/option-select-trigger"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"

interface BaseOptionSelectProps {
  options: UnifiedOptionItemDto[]
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  title?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  ariaLabel?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  filterLocally?: boolean
  isLoading?: boolean
  isFetching?: boolean
  isError?: boolean
  onRetry?: () => void
  hasMore?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
  totalCount?: number
  onOpenChange?: (open: boolean) => void
  selectedLabels?: Record<string, string>
  renderOptionPrefix?: (item: UnifiedOptionItemDto) => React.ReactNode
  renderValuePrefix?: (value: string) => React.ReactNode
}

export interface SingleOptionSelectProps extends BaseOptionSelectProps {
  multiple?: false
  value: string | null | undefined
  onChange: (value: string | null, item?: UnifiedOptionItemDto) => void
}

export interface MultiOptionSelectProps extends BaseOptionSelectProps {
  multiple: true
  value: string[]
  onChange: (values: string[], items: UnifiedOptionItemDto[]) => void
  maxVisibleTags?: number
}

export type OptionSelectProps = SingleOptionSelectProps | MultiOptionSelectProps

function filterOptionsLocally(
  options: UnifiedOptionItemDto[],
  keyword: string
): UnifiedOptionItemDto[] {
  const q = keyword.trim().toLowerCase()
  if (!q) {
    return options
  }
  return options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(q) ||
      opt.value.toLowerCase().includes(q) ||
      (opt.description?.toLowerCase().includes(q) ?? false)
  )
}

function buildLabelMap(
  cached: Record<string, string>,
  selectedLabels: Record<string, string> | undefined,
  options: UnifiedOptionItemDto[]
) {
  const map = new Map<string, string>(Object.entries(cached))
  if (selectedLabels) {
    for (const [k, v] of Object.entries(selectedLabels)) {
      map.set(k, v)
    }
  }
  for (const opt of options) {
    map.set(opt.value, opt.label)
  }
  return map
}

function toSelectedSet(props: OptionSelectProps): Set<string> {
  if (props.multiple) {
    return new Set(props.value)
  }
  return props.value ? new Set([props.value]) : new Set()
}

function useOptionSelectState(props: OptionSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [localSearch, setLocalSearch] = React.useState("")
  const [cachedLabels, setCachedLabels] = React.useState<Record<string, string>>({})

  const searchValue = props.searchValue ?? localSearch
  const handleSearchChange = props.onSearchChange ?? setLocalSearch

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen(next)
      props.onOpenChange?.(next)
    },
    [props]
  )

  const labelMap = React.useMemo(
    () => buildLabelMap(cachedLabels, props.selectedLabels, props.options),
    [cachedLabels, props.options, props.selectedLabels]
  )

  const selectedValues = React.useMemo(() => toSelectedSet(props), [props])

  const visibleOptions = React.useMemo(
    () =>
      props.filterLocally === false
        ? props.options
        : filterOptionsLocally(props.options, searchValue),
    [props.filterLocally, props.options, searchValue]
  )

  const handleSelect = (item: UnifiedOptionItemDto) => {
    setCachedLabels((prev) => ({ ...prev, [item.value]: item.label }))
    if (props.multiple) {
      const exists = props.value.includes(item.value)
      const next = exists
        ? props.value.filter((v) => v !== item.value)
        : [...props.value, item.value]
      props.onChange(
        next,
        props.options.filter((o) => next.includes(o.value))
      )
      return
    }
    props.onChange(item.value, item)
    handleOpenChange(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (props.multiple) {
      props.onChange([], [])
      return
    }
    props.onChange(null)
  }

  const handleRemoveTag = (val: string) => {
    if (!props.multiple) {
      return
    }
    const next = props.value.filter((v) => v !== val)
    props.onChange(
      next,
      props.options.filter((o) => next.includes(o.value))
    )
  }

  return {
    open,
    searchValue,
    handleSearchChange,
    handleOpenChange,
    labelMap,
    selectedValues,
    visibleOptions,
    handleSelect,
    handleClear,
    handleRemoveTag,
    hasValue: props.multiple ? props.value.length > 0 : Boolean(props.value),
    singleValue: props.multiple ? null : props.value,
    multiValues: props.multiple ? props.value : [],
    maxVisibleTags: props.multiple ? (props.maxVisibleTags ?? 2) : 2,
  }
}

export function OptionSelect(props: OptionSelectProps) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const state = useOptionSelectState(props)
  const title = props.title ?? t("sharedUi.optionSelect.title")

  const triggerProps = {
    open: state.open,
    disabled: props.disabled ?? false,
    clearable: props.clearable ?? true,
    hasValue: state.hasValue,
    multiple: Boolean(props.multiple),
    singleValue: state.singleValue,
    multiValues: state.multiValues,
    maxVisibleTags: state.maxVisibleTags,
    labelMap: state.labelMap,
    placeholder: props.placeholder ?? t("sharedUi.optionSelect.placeholder"),
    ariaLabel: props.ariaLabel ?? title,
    className: props.className,
    renderValuePrefix: props.renderValuePrefix,
    onClear: state.handleClear,
    onRemoveTag: state.handleRemoveTag,
  }

  const listNode = (
    <OptionSelectList
      options={state.visibleOptions}
      selectedValues={state.selectedValues}
      multiple={props.multiple}
      searchValue={state.searchValue}
      onSearchChange={state.handleSearchChange}
      searchPlaceholder={props.searchPlaceholder}
      emptyMessage={props.emptyMessage}
      isLoading={props.isLoading}
      isFetching={props.isFetching}
      isError={props.isError}
      onRetry={props.onRetry}
      hasMore={props.hasMore}
      isLoadingMore={props.isLoadingMore}
      onLoadMore={props.onLoadMore}
      totalCount={props.totalCount}
      onSelect={state.handleSelect}
      renderOptionPrefix={props.renderOptionPrefix}
      listClassName={isMobile ? "max-h-none flex-1" : "max-h-64"}
    />
  )

  if (isMobile) {
    return (
      <>
        <OptionSelectTrigger {...triggerProps} onClick={() => state.handleOpenChange(true)} />
        <Drawer
          open={state.open}
          onOpenChange={state.handleOpenChange}
          swipeDirection="down"
          showSwipeHandle
        >
          <DrawerContent className="[--drawer-height:80dvh]">
            <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
              <DrawerTitle className="truncate">{title}</DrawerTitle>
            </DrawerHeader>
            {listNode}
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <Popover open={state.open} onOpenChange={state.handleOpenChange}>
      <PopoverTrigger render={<OptionSelectTrigger {...triggerProps} />} />
      <PopoverContent align="start" className="w-(--anchor-width) min-w-64 gap-0 p-0">
        {listNode}
      </PopoverContent>
    </Popover>
  )
}
