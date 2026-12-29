import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  WorkflowIcon,
  XCircleIcon,
} from "lucide-react"
import type { LeaveWorkflowBindingDto } from "@/api/generated/types/LeaveWorkflowBindingDto"
import {
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { LeaveWorkflowBindingModal } from "@/components/people/leave/setup/leave-workflow-binding-modal"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useLeaveTypesQuery,
  useLeaveWorkflowBindingMutations,
  useLeaveWorkflowBindingsQuery,
} from "@/hooks/use-people-leave-setup"
import { usePeopleTaxBranchOptions } from "@/hooks/use-people-lookups"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

function WorkflowBindingRow({
  item,
  leaveTypeName,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  item: LeaveWorkflowBindingDto
  leaveTypeName?: string
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-medium">{item.triggerKey}</span>
          <Badge variant="outline">
            {tPeople("people.text_886cbff9d9")} {item.priority}
          </Badge>
          <OrgStatusBadge active={item.isActive} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            {tPeople("people.text_3c97e382c7")}{" "}
            <strong>
              {item.leaveTypeRefId
                ? (leaveTypeName ?? item.leaveTypeRefId)
                : tPeople("people.review.all")}
            </strong>
          </span>
          <span>
            {tPeople("people.text_6517d8041e")}{" "}
            <span className="font-mono">{item.workflowDefinitionId}</span>
          </span>
        </div>
      </div>
      <OrgRowActions
        title={item.triggerKey}
        subtitle={tPeople("people.review.priority", { count: item.priority })}
        items={[
          {
            id: "edit",
            label: tPeople("people.review.editBinding"),
            icon: <PencilIcon />,
            onSelect: onEdit,
          },
          {
            id: "toggle",
            label: tPeople(item.isActive ? "people.actions.deactivate" : "people.actions.activate"),
            icon: item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
            onSelect: onToggle,
          },
          {
            id: "delete",
            label: tPeople("people.actions.delete"),
            icon: <Trash2Icon />,
            variant: "destructive",
            separatorBefore: true,
            onSelect: onDelete,
          },
        ]}
      />
    </div>
  )
}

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

  let content: React.ReactNode
  if (query.isLoading) {
    content = (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  } else if (query.isError) {
    content = (
      <OrgErrorState
        title={tPeople("people.text_2b182cf682")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={() => void query.refetch()}
      />
    )
  } else if (items.length === 0) {
    content = (
      <OrgEmptyState
        icon={<WorkflowIcon className="size-6" />}
        title={tPeople("people.text_44abd63c3c")}
        description={tPeople("people.text_1ff42c8cb8")}
        action={
          <Button size="sm" onClick={openCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_45ac50278b")}{" "}
          </Button>
        }
      />
    )
  } else {
    content = (
      <div className="divide-y rounded-xl border bg-card">
        {items.map((item) => (
          <WorkflowBindingRow
            key={item.refId}
            item={item}
            leaveTypeName={
              item.leaveTypeRefId ? leaveTypeNameById.get(item.leaveTypeRefId) : undefined
            }
            onEdit={() => {
              setEditing(item)
              setFormOpen(true)
            }}
            onToggle={() => {
              if (item.isActive) {
                void mutations.deactivate(item.refId)
              } else {
                void mutations.activate(item.refId)
              }
            }}
            onDelete={() => setDeleteTarget(item)}
          />
        ))}
      </div>
    )
  }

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
        <div className="p-4 sm:p-6">{content}</div>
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
