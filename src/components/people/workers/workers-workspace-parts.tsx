import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: tPeople } = useTranslation()

  const workerTypes = usePeopleWorkerTypeOptions()
  const statusOptions = usePeopleRelationshipStatusOptions()
  const hasFilters = Boolean(
    state.keyword.trim() || state.workerType !== "all" || state.status !== "all" || state.asOfDate
  )

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={state.keyword}
        placeholder={tPeople("people.text_43c9bd371c")}
        onChange={(keyword) => onPatch({ keyword })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <PeopleLegalEntityFilter className="w-48" />
      <OrgLookupSelect
        value={state.workerType}
        onValueChange={(v) => onPatch({ workerType: v || "all" })}
        options={workerTypes.options}
        placeholder={tPeople("people.text_a61bff7d3f")}
        emptyOptionValue="all"
        emptyOptionLabel={tPeople("people.text_30c8a0fc9c")}
        className="w-40"
      />
      <OrgLookupSelect
        value={state.status}
        onValueChange={(v) => onPatch({ status: v || "all" })}
        options={statusOptions.options}
        placeholder={tPeople("people.text_bae7d5be70")}
        emptyOptionValue="all"
        emptyOptionLabel={tPeople("people.text_6405179d24")}
        className="w-36"
      />
      <PeopleDatePicker
        ariaLabel={tPeople("people.text_d362764e00")}
        title={tPeople("people.text_13f4349e90")}
        placeholder={tPeople("people.text_d362764e00")}
        value={state.asOfDate}
        onChange={(asOfDate) => onPatch({ asOfDate })}
        className="w-40"
      />
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <XIcon />
          {tPeople("people.text_719ea396ad")}
        </Button>
      )}
      {isMobile && (
        <Button
          size="icon"
          aria-label={tPeople("people.text_25a4defd37")}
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
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_f76fc5c0f2")}
        description={tPeople("people.text_4ca80d42aa")}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title={tPeople("people.text_20f48e4055")}
        description={tPeople("people.text_5121b86f64")}
        action={
          <Button size="sm" onClick={onOpenHire}>
            <PlusIcon />
            {tPeople("people.text_25a4defd37")}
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
