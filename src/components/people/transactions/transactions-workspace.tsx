import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ActivityIcon, XIcon } from "lucide-react"
import type { WorkforceTransactionSummaryDto } from "@/api/generated/types/WorkforceTransactionSummaryDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgPagination,
  OrgSearchInput,
} from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { TransactionDetailPanel } from "@/components/people/transactions/transaction-detail-panel"
import { TransactionsTable } from "@/components/people/transactions/transactions-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePeopleWorkforceActionTypeOptions } from "@/hooks/use-people-lookups"
import { usePeopleTransactionsQuery } from "@/hooks/use-people-transactions"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

const LIFECYCLE_STATES = [
  { value: "Effective", label: "Effective", description: null, disable: false, metadata: {} },
  { value: "Scheduled", label: "Scheduled", description: null, disable: false, metadata: {} },
  { value: "Cancelled", label: "Cancelled", description: null, disable: false, metadata: {} },
]

interface TxToolbarState {
  keyword: string
  actionType: string
  lifecycleState: string
  effectiveFrom: string
  effectiveTo: string
}

const INITIAL_TX_TOOLBAR: TxToolbarState = {
  keyword: "",
  actionType: "all",
  lifecycleState: "all",
  effectiveFrom: "",
  effectiveTo: "",
}

function hasActiveTxFilters(state: TxToolbarState, hasScopedRef: boolean) {
  return (
    hasScopedRef ||
    Boolean(state.keyword.trim() || state.effectiveFrom || state.effectiveTo) ||
    state.actionType !== "all" ||
    state.lifecycleState !== "all"
  )
}

function TransactionsToolbar({
  state,
  hasScopedRef,
  onPatch,
  onReset,
}: Readonly<{
  state: TxToolbarState
  hasScopedRef: boolean
  onPatch: (patch: Partial<TxToolbarState>) => void
  onReset: () => void
}>) {
  const actionTypes = usePeopleWorkforceActionTypeOptions()
  const showClear = hasActiveTxFilters(state, hasScopedRef)

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput value={state.keyword} placeholder="Search summary, reason, or source..." onChange={(keyword) => onPatch({ keyword })} className="min-w-44 flex-1 sm:max-w-xs" />
      <PeopleLegalEntityFilter className="w-48" />
      <OrgLookupSelect value={state.actionType} onValueChange={(v) => onPatch({ actionType: v || "all" })} options={actionTypes.options} placeholder="Action type" emptyOptionValue="all" emptyOptionLabel="All actions" className="w-44" />
      <OrgLookupSelect value={state.lifecycleState} onValueChange={(v) => onPatch({ lifecycleState: v || "all" })} options={LIFECYCLE_STATES} placeholder="State" emptyOptionValue="all" emptyOptionLabel="All states" className="w-36" />
      <PeopleDatePicker
        ariaLabel="Effective from"
        placeholder="From date"
        value={state.effectiveFrom}
        onChange={(effectiveFrom) => onPatch({ effectiveFrom })}
        className="w-40"
      />
      <PeopleDatePicker
        ariaLabel="Effective to"
        placeholder="To date"
        value={state.effectiveTo}
        onChange={(effectiveTo) => onPatch({ effectiveTo })}
        className="w-40"
      />
      {hasScopedRef && <Badge variant="secondary" className="text-xs">Scoped filter active</Badge>}
      {showClear && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <XIcon />
          Clear
        </Button>
      )}
    </div>
  )
}

function TransactionsListBody({
  isLoading,
  isError,
  items,
  onRetry,
  onInspect,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: WorkforceTransactionSummaryDto[]
  onRetry: () => void
  onInspect: (refId: string) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load workforce transactions"
        description="Verify your connection and retry."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<ActivityIcon />}
        title="No workforce transactions recorded"
        description="Every person profile change, hire, seat transfer, and lifecycle event appears here automatically."
      />
    )
  }
  return <TransactionsTable items={items} onInspect={onInspect} />
}

export function TransactionsWorkspace({
  personRefId,
  workRelationshipRefId,
}: Readonly<{
  personRefId?: string
  workRelationshipRefId?: string
}>) {
  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()

  const [pageNumber, setPageNumber] = React.useState(1)
  const [toolbar, setToolbar] = React.useState(INITIAL_TX_TOOLBAR)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const hasScopedRef = Boolean(personRefId || workRelationshipRefId)

  const listQuery = usePeopleTransactionsQuery({
    pageNumber,
    pageSize: 15,
    keyword: useDebouncedValue(toolbar.keyword, 250),
    legalEntityRefId: activeLegalEntityRefId,
    actionType: toolbar.actionType,
    lifecycleState: toolbar.lifecycleState,
    effectiveFrom: toolbar.effectiveFrom,
    effectiveTo: toolbar.effectiveTo,
    personRefId,
    workRelationshipRefId,
  })
  const paged = listQuery.paged

  const handleReset = () => {
    setToolbar(INITIAL_TX_TOOLBAR)
    setPageNumber(1)
    if (hasScopedRef) {
      void navigate({ to: "/people/transactions", replace: true })
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Workforce Transactions"
        description="Immutable bitemporal ledger of workforce events, before/after state snapshots, and scheduled changes."
        count={paged.totalCount}
      />

      <TransactionsToolbar
        state={toolbar}
        hasScopedRef={hasScopedRef}
        onPatch={(p) => { setToolbar((prev) => ({ ...prev, ...p })); setPageNumber(1) }}
        onReset={handleReset}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <TransactionsListBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={paged.items}
          onRetry={() => void listQuery.refetch()}
          onInspect={setInspectRefId}
        />
      </div>

      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel="transactions"
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={setPageNumber}
      />

      <TransactionDetailPanel transactionRefId={inspectRefId} onClose={() => setInspectRefId(null)} />
    </div>
  )
}
