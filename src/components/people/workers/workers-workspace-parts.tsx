import { BriefcaseIcon, PlusIcon, XIcon } from "lucide-react"
import type { WorkRelationshipSummaryDto } from "@/api/generated/types/WorkRelationshipSummaryDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgSearchInput,
} from "@/components/organization/shared/org-list-primitives"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { WorkersTable } from "@/components/people/workers/workers-table"
import { Button } from "@/components/ui/button"
import {
  usePeopleRelationshipStatusOptions,
  usePeopleWorkerTypeOptions,
} from "@/hooks/use-people-lookups"

export interface WorkersToolbarState {
  keyword: string
  workerType: string
  status: string
  asOfDate: string
}

export function WorkersToolbar({
  isMobile,
  state,
  onPatch,
  onReset,
  onOpenHire,
}: Readonly<{
  isMobile: boolean
  state: WorkersToolbarState
  onPatch: (patch: Partial<WorkersToolbarState>) => void
  onReset: () => void
  onOpenHire: () => void
}>) {
  const workerTypes = usePeopleWorkerTypeOptions()
  const statusOptions = usePeopleRelationshipStatusOptions()
  const hasFilters = Boolean(
    state.keyword.trim() ||
      state.workerType !== "all" ||
      state.status !== "all" ||
      state.asOfDate
  )

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={state.keyword}
        placeholder="Search worker code, name, or email..."
        onChange={(keyword) => onPatch({ keyword })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <PeopleLegalEntityFilter className="w-48" />
      <OrgLookupSelect
        value={state.workerType}
        onValueChange={(v) => onPatch({ workerType: v || "all" })}
        options={workerTypes.options}
        placeholder="Worker type"
        emptyOptionValue="all"
        emptyOptionLabel="All types"
        className="w-40"
      />
      <OrgLookupSelect
        value={state.status}
        onValueChange={(v) => onPatch({ status: v || "all" })}
        options={statusOptions.options}
        placeholder="Status"
        emptyOptionValue="all"
        emptyOptionLabel="All statuses"
        className="w-36"
      />
      <PeopleDatePicker
        ariaLabel="As-of date"
        title="Point-in-time As-Of date evaluation"
        placeholder="As-of date"
        value={state.asOfDate}
        onChange={(asOfDate) => onPatch({ asOfDate })}
        className="w-40"
      />
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <XIcon />
          Clear
        </Button>
      )}
      {isMobile && (
        <Button
          size="icon"
          aria-label="Hire worker"
          className="ml-auto shrink-0"
          onClick={onOpenHire}
        >
          <PlusIcon />
        </Button>
      )}
    </div>
  )
}

export function WorkersListBody({
  isLoading,
  isError,
  items,
  onRetry,
  onOpenHire,
  onInspect,
  onOpenFullPage,
  onOpenPerson,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: WorkRelationshipSummaryDto[]
  onRetry: () => void
  onOpenHire: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onOpenPerson: (personRefId: string) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load workers"
        description="Verify your connection and retry."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title="No work relationships found"
        description="Hire an existing person into a legal entity to manage seats, lifecycle, and costing."
        action={
          <Button size="sm" onClick={onOpenHire}>
            <PlusIcon />
            Hire worker
          </Button>
        }
      />
    )
  }
  return (
    <WorkersTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onOpenPerson={onOpenPerson}
    />
  )
}
