import { PlusIcon, UsersIcon, XIcon } from "lucide-react"
import type { PersonSummaryDto } from "@/api/generated/types/PersonSummaryDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgSearchInput,
} from "@/components/organization/shared/org-list-primitives"
import { PersonsTable } from "@/components/people/persons/persons-table"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { Button } from "@/components/ui/button"

const BOUND_OPTIONS = [
  { value: "bound", label: "Bound user", description: null, disable: false, metadata: {} },
  { value: "unbound", label: "Unbound", description: null, disable: false, metadata: {} },
]
const STATUS_OPTIONS = [
  { value: "active", label: "Active", description: null, disable: false, metadata: {} },
  { value: "inactive", label: "Inactive", description: null, disable: false, metadata: {} },
]

export interface PersonsToolbarState {
  keyword: string
  boundFilter: "all" | "bound" | "unbound"
  statusFilter: "all" | "active" | "inactive"
}

export function PersonsToolbar({
  isMobile,
  state,
  onPatch,
  onReset,
  onOpenCreate,
}: Readonly<{
  isMobile: boolean
  state: PersonsToolbarState
  onPatch: (patch: Partial<PersonsToolbarState>) => void
  onReset: () => void
  onOpenCreate: () => void
}>) {
  const hasFilters = Boolean(
    state.keyword.trim() ||
      state.boundFilter !== "all" ||
      state.statusFilter !== "all"
  )

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={state.keyword}
        placeholder="Search name, nickname, or email..."
        onChange={(keyword) => onPatch({ keyword })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <PeopleLegalEntityFilter className="w-48" />
      <OrgLookupSelect
        value={state.boundFilter}
        onValueChange={(v) =>
          onPatch({ boundFilter: (v || "all") as PersonsToolbarState["boundFilter"] })
        }
        options={BOUND_OPTIONS}
        placeholder="User account"
        emptyOptionValue="all"
        emptyOptionLabel="All accounts"
        className="w-36"
      />
      <OrgLookupSelect
        value={state.statusFilter}
        onValueChange={(v) =>
          onPatch({ statusFilter: (v || "all") as PersonsToolbarState["statusFilter"] })
        }
        options={STATUS_OPTIONS}
        placeholder="Status"
        emptyOptionValue="all"
        emptyOptionLabel="All statuses"
        className="w-32"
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
          aria-label="Add person"
          className="ml-auto shrink-0"
          onClick={onOpenCreate}
        >
          <PlusIcon />
        </Button>
      )}
    </div>
  )
}

export function PersonsListBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onHire,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: PersonSummaryDto[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (personRefId: string) => void
  onOpenFullPage: (personRefId: string) => void
  onHire: (personRefId: string) => void
  onToggleActive: (item: PersonSummaryDto) => void
  onDelete: (item: PersonSummaryDto) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load persons"
        description="Verify your connection and retry."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<UsersIcon />}
        title="No person profiles found"
        description="Create a workforce person record to start onboarding and company engagements."
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            Add person
          </Button>
        }
      />
    )
  }
  return (
    <PersonsTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onHire={onHire}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}
