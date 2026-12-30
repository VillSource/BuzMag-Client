import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import {
  OrgDeleteDialog,
  OrgPagination,
} from "@/components/organization/shared/org-list-primitives"
import { ShiftFormModal } from "@/components/people/time-attendance/shift-form-modal"
import { ShiftsListContent } from "@/components/people/time-attendance/shifts-tab-parts"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useShiftDefinitionMutations, useShiftDefinitionsQuery } from "@/hooks/use-people-shifts"

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const

export function ShiftsTab() {
  const { t: tPeople } = useTranslation()

  const [pageNumber, setPageNumber] = React.useState(1)
  const [keyword, setKeyword] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<ShiftDefinitionDto | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<ShiftDefinitionDto | null>(null)

  const query = useShiftDefinitionsQuery({
    pageNumber,
    pageSize: 24,
    keyword: useDebouncedValue(keyword, 250),
    isActive: statusFilter === null ? undefined : statusFilter === "active",
  })
  const mutations = useShiftDefinitionMutations()
  const paged = query.paged
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value)
              setPageNumber(1)
            }}
            placeholder={tPeople("people.text_2597e50e87")}
            className="w-56 sm:w-64"
          />
          <LabeledSelect
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v)
              setPageNumber(1)
            }}
            options={STATUS_OPTIONS.map(({ value }) => ({
              value,
              label: tPeople(`people.actions.${value}`),
            }))}
            emptyOptionLabel={tPeople("people.text_6405179d24")}
            ariaLabel={tPeople("people.text_f43653d7fa")}
            className="w-36"
          />
        </div>
        <Button size="sm" onClick={openCreate}>
          <PlusIcon />
          {tPeople("people.text_035bfe7805")}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          {
            <ShiftsListContent
              query={query}
              openCreate={openCreate}
              setEditing={setEditing}
              setFormOpen={setFormOpen}
              mutations={mutations}
              setDeleteTarget={setDeleteTarget}
            />
          }
        </div>
      </ScrollArea>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={tPeople("people.text_19e143683e")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={setPageNumber}
      />
      <ShiftFormModal
        open={formOpen}
        shift={editing}
        isPending={mutations.isSaving}
        onOpenChange={setFormOpen}
        onCreate={mutations.createShift}
        onUpdate={mutations.updateShift}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={tPeople("people.text_d6973c5004")}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description={tPeople("people.text_4fcc0b44e3")}
        isPending={mutations.isDeleting}
        onOpenChange={(n) => !n && setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return
          await mutations.deleteShift(deleteTarget.refId)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
