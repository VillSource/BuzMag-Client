import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k015dfc5eb3", {
          defaultValue: "Search sequence rules…",
        })}
        onChange={onSearch}
      />
      <MasterDataLookupSelect
        lookupKey="documentTypes"
        value={docType}
        onChange={onDocType}
        placeholder={_adminOrgT("adminConsole.text.k023a22632b", { defaultValue: "All doc types" })}
        title={_adminOrgT("adminConsole.text.k8957e4bb47", {
          defaultValue: "Filter by Document Type",
        })}
        className="w-44"
      />
      <MasterDataEnumSelect
        enumKey="sequenceResetPolicies"
        value={resetPolicy}
        onChange={onResetPolicy}
        placeholder={_adminOrgT("adminConsole.text.k299d0ad6b9", { defaultValue: "Reset policy" })}
        title={_adminOrgT("adminConsole.text.k1b8434e618", {
          defaultValue: "Filter by Reset Policy",
        })}
        className="w-40"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k05c4128dcf", { defaultValue: "Add Rule" })}
      </Button>
    </div>
  )
}

function useSequenceRulesTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [docType, setDocType] = React.useState<string | null>(null)
  const [resetPolicy, setResetPolicy] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<NumberSequenceRuleDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<NumberSequenceRuleDto | null>(null)
  const [deleting, setDeleting] = React.useState<NumberSequenceRuleDto | null>(null)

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
      {
        onSuccess: () => {
          setDeleting(null)
          setSelected(null)
        },
      }
    )
  }

  return {
    setPage,
    search,
    setSearch,
    docType,
    setDocType,
    resetPolicy,
    setResetPolicy,
    status,
    setStatus,
    selected,
    setSelected,
    formOpen,
    setFormOpen,
    editing,
    setEditing,
    deleting,
    setDeleting,
    query,
    mutations,
    handleToggleActive,
    handleDeleteConfirm,
  }
}

export function SequenceRulesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = useSequenceRulesTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SequenceRulesToolbar
        search={state.search}
        docType={state.docType}
        resetPolicy={state.resetPolicy}
        status={state.status}
        onSearch={(v) => {
          state.setSearch(v)
          state.setPage(1)
        }}
        onDocType={(v) => {
          state.setDocType(v)
          state.setPage(1)
        }}
        onResetPolicy={(v) => {
          state.setResetPolicy(v)
          state.setPage(1)
        }}
        onStatus={(v) => {
          state.setStatus(v)
          state.setPage(1)
        }}
        onAdd={() => {
          state.setEditing(null)
          state.setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={state.query.isLoading}
        isError={state.query.isError}
        isEmpty={state.query.items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.sequences.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.sequences.errors.loadDescription")}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<HashIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.ka9bc6f824e", {
          defaultValue: "No sequence rules found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.kc8c01d8f27", {
          defaultValue: "Create a numbering rule or seed defaults.",
        })}
        mobileContent={
          <SequenceRulesMobileList items={state.query.items} onSelect={state.setSelected} />
        }
        desktopContent={
          <SequenceRulesTable items={state.query.items} onSelect={state.setSelected} />
        }
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.sequences.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <SequenceRuleDetailPanel
        rule={state.selected}
        onClose={() => state.setSelected(null)}
        onEdit={(rule) => {
          state.setEditing(rule)
          state.setFormOpen(true)
        }}
        onDelete={state.setDeleting}
        onToggleActive={state.handleToggleActive}
      />
      <SequenceRuleFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.kaea5896ece", {
          defaultValue: "Delete sequence rule?",
        })}
        targetName={state.deleting ? `${state.deleting.code} (${state.deleting.name})` : ""}
        description="will be permanently deleted."
        isPending={state.mutations.remove.isPending}
        onOpenChange={(o) => {
          if (!o) {
            state.setDeleting(null)
          }
        }}
        onConfirm={state.handleDeleteConfirm}
      />
    </div>
  )
}
