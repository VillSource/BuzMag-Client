import * as React from "react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { MasterDataFlag } from "@/components/shared/master-data-flag"
import { OptionSelect } from "@/components/shared/option-select"
import {
  useMasterDataEnumOptions,
  useMasterDataLookupInfiniteOptions,
} from "@/hooks/use-master-data-options"
import type { MasterDataFlagKind } from "@/lib/master-data/flag-codes"
import type {
  MasterDataEnumKey,
  MasterDataLookupFilterMap,
  MasterDataLookupKey,
} from "@/lib/master-data/master-data-options-config"

const LOOKUP_FLAG_KIND: Partial<Record<MasterDataLookupKey, MasterDataFlagKind>> =
  {
    countries: "country",
    regions: "country",
    languages: "language",
    currencies: "currency",
  }

interface SharedMasterDataSelectProps {
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  title?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  ariaLabel?: string
  selectedLabels?: Record<string, string>
}

export type MasterDataEnumSelectProps = SharedMasterDataSelectProps & {
  enumKey: MasterDataEnumKey
  enabled?: boolean
} & (
    | {
        multiple?: false
        value: string | null | undefined
        onChange: (value: string | null, item?: UnifiedOptionItemDto) => void
      }
    | {
        multiple: true
        value: string[]
        onChange: (values: string[], items: UnifiedOptionItemDto[]) => void
        maxVisibleTags?: number
      }
  )

export function MasterDataEnumSelect(props: MasterDataEnumSelectProps) {
  const { enumKey, enabled = true, ...rest } = props
  const [hasOpened, setHasOpened] = React.useState(false)
  const hasValue = props.multiple
    ? props.value.length > 0
    : Boolean(props.value)
  const { options, isLoading, isFetching, isError, refetch } =
    useMasterDataEnumOptions(enumKey, {
      enabled: enabled && (hasOpened || hasValue),
    })

  return (
    <OptionSelect
      {...rest}
      options={options}
      filterLocally
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      onRetry={() => void refetch()}
      onOpenChange={(open) => {
        if (open) {
          setHasOpened(true)
        }
      }}
    />
  )
}

export type MasterDataLookupSelectProps<K extends MasterDataLookupKey> =
  SharedMasterDataSelectProps & {
    lookupKey: K
    filters?: MasterDataLookupFilterMap[K]
    pageSize?: number
    enabled?: boolean
  } & (
      | {
          multiple?: false
          value: string | null | undefined
          onChange: (value: string | null, item?: UnifiedOptionItemDto) => void
        }
      | {
          multiple: true
          value: string[]
          onChange: (values: string[], items: UnifiedOptionItemDto[]) => void
          maxVisibleTags?: number
        }
    )

export function MasterDataLookupSelect<K extends MasterDataLookupKey>(
  props: MasterDataLookupSelectProps<K>
) {
  const { lookupKey, filters, pageSize, enabled = true, ...rest } = props
  const [search, setSearch] = React.useState("")
  const [hasOpened, setHasOpened] = React.useState(false)
  const hasValue = props.multiple
    ? props.value.length > 0
    : Boolean(props.value)

  const query = useMasterDataLookupInfiniteOptions(lookupKey, {
    keyword: search,
    filters,
    pageSize,
    enabled: enabled && (hasOpened || hasValue),
  })

  const flagKind = LOOKUP_FLAG_KIND[lookupKey]

  return (
    <OptionSelect
      {...rest}
      options={query.options}
      searchValue={search}
      onSearchChange={setSearch}
      filterLocally={false}
      isLoading={query.isLoading}
      isFetching={query.isFetching}
      isError={query.isError}
      onRetry={() => void query.refetch()}
      hasMore={query.hasNextPage}
      isLoadingMore={query.isFetchingNextPage}
      onLoadMore={() => void query.fetchNextPage()}
      totalCount={query.totalCount}
      renderOptionPrefix={
        flagKind
          ? (item) => <MasterDataFlag kind={flagKind} code={item.value} />
          : undefined
      }
      renderValuePrefix={
        flagKind
          ? (val) => <MasterDataFlag kind={flagKind} code={val} />
          : undefined
      }
      onOpenChange={(open) => {
        if (open) {
          setHasOpened(true)
        }
      }}
    />
  )
}
