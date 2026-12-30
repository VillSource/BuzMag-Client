import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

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

export function WorkflowBindingsContent({
  isLoading,
  isError,
  items,
  leaveTypeNameById,
  onRetry,
  onCreate,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: LeaveWorkflowBindingDto[]
  leaveTypeNameById: Map<string, string>
  onRetry: () => void
  onCreate: () => void
  onEdit: (item: LeaveWorkflowBindingDto) => void
  onToggle: (item: LeaveWorkflowBindingDto) => void
  onDelete: (item: LeaveWorkflowBindingDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_2b182cf682")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<WorkflowIcon className="size-6" />}
        title={tPeople("people.text_44abd63c3c")}
        description={tPeople("people.text_1ff42c8cb8")}
        action={
          <Button size="sm" onClick={onCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_45ac50278b")}{" "}
          </Button>
        }
      />
    )
  }
  return (
    <div className="divide-y rounded-xl border bg-card">
      {items.map((item) => (
        <WorkflowBindingRow
          key={item.refId}
          item={item}
          leaveTypeName={
            item.leaveTypeRefId ? leaveTypeNameById.get(item.leaveTypeRefId) : undefined
          }
          onEdit={() => onEdit(item)}
          onToggle={() => onToggle(item)}
          onDelete={() => onDelete(item)}
        />
      ))}
    </div>
  )
}
