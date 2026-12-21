import { PlusIcon, WalletIcon, XIcon } from "lucide-react"
import type { CostCenterFunctionTypeResponse } from "@/api/generated/types/CostCenterFunctionTypeResponse"
import type { CostCenterSummaryResponse } from "@/api/generated/types/CostCenterSummaryResponse"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { CostCentersTable } from "@/components/organization/cost-centers/cost-centers-table"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgSearchInput,
} from "@/components/organization/shared/org-list-primitives"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CostCenterFilters } from "@/hooks/use-org-cost-centers"

export { CostCentersOverlays } from "@/components/organization/cost-centers/cost-centers-overlays"

function CostCenterSelectFilters({
  functionType,
  fnTypes,
  postingFilter,
  statusFilter,
  onFunctionTypeChange,
  onPostingChange,
  onStatusChange,
}: {
  functionType: string
  fnTypes: CostCenterFunctionTypeResponse[]
  postingFilter: CostCenterFilters["postingFilter"]
  statusFilter: CostCenterFilters["statusFilter"]
  onFunctionTypeChange: (v: string) => void
  onPostingChange: (v: CostCenterFilters["postingFilter"]) => void
  onStatusChange: (v: CostCenterFilters["statusFilter"]) => void
}) {
  return (
    <>
      <Select value={functionType} onValueChange={(v) => onFunctionTypeChange(v ?? "all")}>
        <SelectTrigger className="w-40">
          <SelectValue placeholder="All functions" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All functions</SelectItem>
          {fnTypes.map((ft) => (
            <SelectItem key={ft.key} value={ft.key}>
              {ft.displayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={postingFilter}
        onValueChange={(v) =>
          onPostingChange((v ?? "all") as CostCenterFilters["postingFilter"])
        }
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="Posting" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All posting</SelectItem>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="blocked">Blocked</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={statusFilter}
        onValueChange={(v) =>
          onStatusChange((v ?? "all") as CostCenterFilters["statusFilter"])
        }
      >
        <SelectTrigger className="w-28">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>
    </>
  )
}

export function CostCentersToolbar({
  isMobile,
  legalEntityRefId,
  legalEntityOptions,
  keyword,
  functionType,
  fnTypes,
  postingFilter,
  statusFilter,
  hasFilters,
  onLegalEntityChange,
  onKeywordChange,
  onFunctionTypeChange,
  onPostingChange,
  onStatusChange,
  onClear,
  onOpenCreate,
}: {
  isMobile: boolean
  legalEntityRefId: string
  legalEntityOptions: UnifiedOptionItemDto[]
  keyword: string
  functionType: string
  fnTypes: CostCenterFunctionTypeResponse[]
  postingFilter: CostCenterFilters["postingFilter"]
  statusFilter: CostCenterFilters["statusFilter"]
  hasFilters: boolean
  onLegalEntityChange: (v: string) => void
  onKeywordChange: (v: string) => void
  onFunctionTypeChange: (v: string) => void
  onPostingChange: (v: CostCenterFilters["postingFilter"]) => void
  onStatusChange: (v: CostCenterFilters["statusFilter"]) => void
  onClear: () => void
  onOpenCreate: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgLookupSelect
        value={legalEntityRefId}
        options={legalEntityOptions}
        placeholder="All legal entities"
        emptyOptionValue="all"
        emptyOptionLabel="All legal entities"
        className="w-44"
        ariaLabel="Legal entity filter"
        onValueChange={onLegalEntityChange}
      />
      <OrgSearchInput
        value={keyword}
        placeholder="Search cost centers..."
        onChange={onKeywordChange}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <CostCenterSelectFilters
        functionType={functionType}
        fnTypes={fnTypes}
        postingFilter={postingFilter}
        statusFilter={statusFilter}
        onFunctionTypeChange={onFunctionTypeChange}
        onPostingChange={onPostingChange}
        onStatusChange={onStatusChange}
      />
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <XIcon />
          Clear
        </Button>
      )}
      {isMobile && (
        <Button type="button" size="icon" aria-label="Add cost center" className="ml-auto shrink-0" onClick={onOpenCreate}>
          <PlusIcon />
        </Button>
      )}
    </div>
  )
}

export function CostCentersBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onTogglePosting,
  onDelete,
}: {
  isLoading: boolean
  isError: boolean
  items: CostCenterSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: CostCenterSummaryResponse) => void
  onTogglePosting: (item: CostCenterSummaryResponse) => void
  onDelete: (item: CostCenterSummaryResponse) => void
}) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load cost centers"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<WalletIcon />}
        title="No cost centers found"
        description="Create a cost center to map financial functions and posting controls."
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            Add cost center
          </Button>
        }
      />
    )
  }
  return (
    <CostCentersTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onTogglePosting={onTogglePosting}
      onDelete={onDelete}
    />
  )
}
