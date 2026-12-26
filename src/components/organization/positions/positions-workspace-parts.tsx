import { BriefcaseIcon, PlusIcon, XIcon } from "lucide-react"
import type { PositionSummaryResponse } from "@/api/generated/types/PositionSummaryResponse"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { PositionsTable } from "@/components/organization/positions/positions-table"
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
import type { PositionFilters } from "@/hooks/use-org-positions"

export { PositionsOverlays } from "@/components/organization/positions/positions-overlays"

export function PositionsToolbar({
  legalEntityRefId,
  legalEntityOptions,
  keyword,
  orgUnitRefId,
  unitOptions,
  jobRefId,
  jobOptions,
  jobGradeRefId,
  gradeOptions,
  leadershipFilter,
  statusFilter,
  hasFilters,
  onLegalEntityChange,
  onKeywordChange,
  onOrgUnitChange,
  onJobChange,
  onGradeChange,
  onLeadershipChange,
  onStatusChange,
  onClear,
}: Readonly<{
  legalEntityRefId: string
  legalEntityOptions: UnifiedOptionItemDto[]
  keyword: string
  orgUnitRefId: string
  unitOptions: UnifiedOptionItemDto[]
  jobRefId: string
  jobOptions: UnifiedOptionItemDto[]
  jobGradeRefId: string
  gradeOptions: UnifiedOptionItemDto[]
  leadershipFilter: PositionFilters["leadershipFilter"]
  statusFilter: PositionFilters["statusFilter"]
  hasFilters: boolean
  onLegalEntityChange: (v: string) => void
  onKeywordChange: (v: string) => void
  onOrgUnitChange: (v: string) => void
  onJobChange: (v: string) => void
  onGradeChange: (v: string) => void
  onLeadershipChange: (v: PositionFilters["leadershipFilter"]) => void
  onStatusChange: (v: PositionFilters["statusFilter"]) => void
  onClear: () => void
}>) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgLookupSelect value={legalEntityRefId} options={legalEntityOptions} placeholder="All legal entities" emptyOptionValue="all" emptyOptionLabel="All legal entities" className="w-44" ariaLabel="Legal entity filter" onValueChange={onLegalEntityChange} />
      <OrgSearchInput value={keyword} placeholder="Search positions..." onChange={onKeywordChange} className="min-w-40 flex-1 sm:max-w-xs" />
      <OrgLookupSelect value={orgUnitRefId} options={unitOptions} placeholder="All units" emptyOptionValue="all" emptyOptionLabel="All units" className="w-40" onValueChange={onOrgUnitChange} />
      <OrgLookupSelect value={jobRefId} options={jobOptions} placeholder="All jobs" emptyOptionValue="all" emptyOptionLabel="All jobs" className="w-36" onValueChange={onJobChange} />
      <OrgLookupSelect value={jobGradeRefId} options={gradeOptions} placeholder="All grades" emptyOptionValue="all" emptyOptionLabel="All grades" className="w-32" onValueChange={onGradeChange} />
      <Select value={leadershipFilter} onValueChange={(v) => onLeadershipChange((v ?? "all") as PositionFilters["leadershipFilter"])}>
        <SelectTrigger className="w-34">
          <SelectValue placeholder="Role type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All seats</SelectItem>
          <SelectItem value="leadership">Leadership</SelectItem>
          <SelectItem value="non-leadership">Individual</SelectItem>
        </SelectContent>
      </Select>
      <Select value={statusFilter} onValueChange={(v) => onStatusChange((v ?? "all") as PositionFilters["statusFilter"])}>
        <SelectTrigger className="w-28">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <XIcon />
          Clear
        </Button>
      )}
    </div>
  )
}

export function PositionsBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: PositionSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: PositionSummaryResponse) => void
  onDelete: (item: PositionSummaryResponse) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load positions"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title="No positions found"
        description="Create positions to establish reporting chains and headcount seats."
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            Add position
          </Button>
        }
      />
    )
  }
  return (
    <PositionsTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}
