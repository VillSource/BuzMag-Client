import * as React from "react"
import { HashIcon, PlusIcon } from "lucide-react"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import { SequenceRuleDetailPanel } from "@/components/admin-console/master-data/sequences/sequence-rule-detail-panel"
import { SequenceRuleFormModal } from "@/components/admin-console/master-data/sequences/sequence-rule-form-modal"
import {
  SequenceRulesMobileList,
  SequenceRulesTable,
} from "@/components/admin-console/master-data/sequences/sequence-rules-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useNumberSequenceMutations,
  useNumberSequenceRulesQuery,
} from "@/hooks/use-master-data-sequences"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function SequenceRulesToolbar({
  search,
  docType,
  resetPolicy,
  status,
  onSearch,
  onDocType,
  onResetPolicy,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  docType: string | null
  resetPolicy: string | null
  status: string
  onSearch: (v: string) => void
  onDocType: (v: string | null) => void
  onResetPolicy: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput value={search} placeholder="Search sequence rules…" onChange={onSearch} />
      <MasterDataLookupSelect lookupKey="documentTypes" value={docType} onChange={onDocType} placeholder="All doc types" title="Filter by Document Type" className="w-44" />
      <MasterDataEnumSelect enumKey="sequenceResetPolicies" value={resetPolicy} onChange={onResetPolicy} placeholder="Reset policy" title="Filter by Reset Policy" className="w-40" />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        Add Rule
      </Button>
    </div>
  )
}

export function SequenceRulesTab() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [docType, setDocType] = React.useState<string | null>(null)
  const [resetPolicy, setResetPolicy] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<NumberSequenceRuleDto | null>(
    null
  )
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<NumberSequenceRuleDto | null>(
    null
  )
  const [deleting, setDeleting] = React.useState<NumberSequenceRuleDto | null>(
    null
  )

  const keyword = useDebouncedValue(search, 250)
  const query = useNumberSequenceRulesQuery({
    pageNumber: page,
    keyword,
    documentTypeCode: docType,
    resetPolicy,
    isActive: parseActiveFilter(status),
  })
  const mutations = useNumberSequenceMutations()

  const handleToggleActive = (item: NumberSequenceRuleDto) => {
    const target = item.isActive ? mutations.deactivate : mutations.activate
    target.mutate(
      { path: { code: item.code } },
      {
        onSuccess: () =>
          setSelected((prev) =>
            prev?.code === item.code ? { ...prev, isActive: !item.isActive } : prev
          ),
      }
    )
  }

  const handleDeleteConfirm = () => {
    if (!deleting) {
      return
    }
    mutations.remove.mutate(
      { path: { code: deleting.code } },
      { onSuccess: () => { setDeleting(null); setSelected(null) } }
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SequenceRulesToolbar search={search} docType={docType} resetPolicy={resetPolicy} status={status} onSearch={(v) => { setSearch(v); setPage(1) }} onDocType={(v) => { setDocType(v); setPage(1) }} onResetPolicy={(v) => { setResetPolicy(v); setPage(1) }} onStatus={(v) => { setStatus(v); setPage(1) }} onAdd={() => { setEditing(null); setFormOpen(true) }} />
      <MasterDataListViewport isLoading={query.isLoading} isError={query.isError} isEmpty={query.items.length === 0} errorTitle="Failed to load sequence rules" errorDescription="Could not fetch number sequence rules." onRetry={() => void query.refetch()} emptyIcon={<HashIcon />} emptyTitle="No sequence rules found" emptyDescription="Create a numbering rule or seed defaults." mobileContent={<SequenceRulesMobileList items={query.items} onSelect={setSelected} />} desktopContent={<SequenceRulesTable items={query.items} onSelect={setSelected} />} />
      <AdminPagination pageNumber={query.meta.pageNumber} totalPages={query.meta.totalPages} totalCount={query.meta.totalCount} itemLabel="sequence rules" hasPrevious={query.meta.hasPrevious} hasNext={query.meta.hasNext} onPageChange={setPage} />
      <SequenceRuleDetailPanel rule={selected} onClose={() => setSelected(null)} onEdit={(rule) => { setEditing(rule); setFormOpen(true) }} onDelete={setDeleting} onToggleActive={handleToggleActive} />
      <SequenceRuleFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <AdminDeleteDialog open={Boolean(deleting)} title="Delete sequence rule?" targetName={deleting ? `${deleting.code} (${deleting.name})` : ""} description="will be permanently deleted." isPending={mutations.remove.isPending} onOpenChange={(o) => { if (!o) { setDeleting(null) } }} onConfirm={handleDeleteConfirm} />
    </div>
  )
}
