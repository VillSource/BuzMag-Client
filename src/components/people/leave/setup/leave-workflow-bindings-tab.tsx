import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { LeaveWorkflowBindingDto } from "@/api/generated/types/LeaveWorkflowBindingDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { LeaveWorkflowBindingModal } from "@/components/people/leave/setup/leave-workflow-binding-modal"
import { WorkflowBindingsContent } from "@/components/people/leave/setup/leave-workflow-bindings-tab-parts"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  useLeaveTypesQuery,
  useLeaveWorkflowBindingMutations,
  useLeaveWorkflowBindingsQuery,
} from "@/hooks/use-people-leave-setup"
import { usePeopleTaxBranchOptions } from "@/hooks/use-people-lookups"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

export function LeaveWorkflowBindingsTab() {
  const { t: tPeople } = useTranslation()

  const { activeLegalEntityRefId } = useOrganizationContext()
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeaveWorkflowBindingDto | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeaveWorkflowBindingDto | null>(null)

  const query = useLeaveWorkflowBindingsQuery()
  const leaveTypesQuery = useLeaveTypesQuery()
  const branchQuery = usePeopleTaxBranchOptions(activeLegalEntityRefId)
  const mutations = useLeaveWorkflowBindingMutations()
  const items = query.paged.items
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const leaveTypeNameById = React.useMemo(
    () => new Map(leaveTypesQuery.paged.items.map((lt) => [lt.refId, lt.name])),
    [leaveTypesQuery.paged.items]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <PeopleLegalEntityFilter className="w-48" />
          <span className="text-xs text-muted-foreground">{tPeople("people.text_6a4682ec7d")}</span>
        </div>
        <Button size="sm" onClick={openCreate}>
          <PlusIcon />
          {tPeople("people.text_45ac50278b")}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <WorkflowBindingsContent
            isLoading={query.isLoading}
            isError={query.isError}
            items={items}
            leaveTypeNameById={leaveTypeNameById}
            onRetry={() => void query.refetch()}
            onCreate={openCreate}
            onEdit={(item) => {
              setEditing(item)
              setFormOpen(true)
            }}
            onToggle={(item) => {
              if (item.isActive) {
                void mutations.deactivate(item.refId)
              } else {
                void mutations.activate(item.refId)
              }
            }}
            onDelete={setDeleteTarget}
          />
        </div>
      </ScrollArea>
      <LeaveWorkflowBindingModal
        open={formOpen}
        binding={editing}
        leaveTypes={leaveTypesQuery.paged.items}
        branchOptions={branchQuery.options}
        isPending={mutations.isSaving}
        onOpenChange={setFormOpen}
        onCreate={mutations.create}
        onUpdate={mutations.update}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={tPeople("people.text_f7763f2d5e")}
        targetName={deleteTarget?.triggerKey ?? ""}
        description={tPeople("people.text_4fcc0b44e3")}
        isPending={mutations.isDeleting}
        onOpenChange={(n) => !n && setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return
          await mutations.remove(deleteTarget.refId)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
