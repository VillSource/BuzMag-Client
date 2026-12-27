import * as React from "react"
import {
  CheckCircle2Icon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  TagIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import {
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { LeaveTypeFormModal } from "@/components/people/leave/setup/leave-type-form-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useLeaveTypeMutations,
  useLeaveTypesQuery,
} from "@/hooks/use-people-leave-setup"

function collectLeaveTypeTags(lt: LeaveTypeDto): string[] {
  const tags: string[] = []
  if (lt.allowFullDay) tags.push("Full Day")
  if (lt.allowHalfDay) tags.push("Half Day")
  if (lt.allowHour) tags.push("Hourly")
  if (lt.allowNegativeBalance) tags.push("Negative OK")
  return tags
}

function LeaveTypeRow({
  lt,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  lt: LeaveTypeDto
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}>) {
  const tags = collectLeaveTypeTags(lt)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{lt.code}</span>
          <span className="truncate text-sm font-semibold">{lt.name}</span>
          <OrgStatusBadge active={lt.isActive} />
          <Badge variant={lt.isPaid ? "secondary" : "outline"}>{lt.isPaid ? "Paid" : "Unpaid"}</Badge>
          {lt.isCompOff && <Badge variant="outline">Comp-Off</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
          {lt.requiresAttachment && (
            <Badge variant="outline" className="gap-1"><PaperclipIcon className="size-2.5" />Attachment Required</Badge>
          )}
        </div>
      </div>
      <OrgRowActions
        title={lt.name}
        subtitle={lt.code}
        items={[
          { id: "edit", label: "Edit leave type", icon: <PencilIcon />, onSelect: onEdit },
          { id: "toggle", label: lt.isActive ? "Deactivate" : "Activate", icon: lt.isActive ? <XCircleIcon /> : <CheckCircle2Icon />, onSelect: onToggle },
          { id: "delete", label: "Delete", icon: <Trash2Icon />, variant: "destructive", separatorBefore: true, onSelect: onDelete },
        ]}
      />
    </div>
  )
}

export function LeaveTypesTab() {
  const [keyword, setKeyword] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeaveTypeDto | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeaveTypeDto | null>(null)

  const query = useLeaveTypesQuery({ keyword: useDebouncedValue(keyword, 250) })
  const mutations = useLeaveTypeMutations()
  const items = query.paged.items
  const openCreate = () => { setEditing(null); setFormOpen(true) }

  let content: React.ReactNode
  if (query.isLoading) {
    content = (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => <Skeleton key={k} className="h-16 rounded-lg" />)}
      </div>
    )
  } else if (query.isError) {
    content = <OrgErrorState title="Could not load leave types" description="Verify your connection or permissions and try again." onRetry={() => void query.refetch()} />
  } else if (items.length === 0) {
    content = (
      <OrgEmptyState
        icon={<TagIcon className="size-6" />}
        title="No leave types yet"
        description="Define Annual, Sick, Personal, or Comp-Off leave types."
        action={<Button size="sm" onClick={openCreate}><PlusIcon />New Leave Type</Button>}
      />
    )
  } else {
    content = (
      <div className="divide-y rounded-xl border bg-card">
        {items.map((lt) => (
          <LeaveTypeRow
            key={lt.refId}
            lt={lt}
            onEdit={() => { setEditing(lt); setFormOpen(true) }}
            onToggle={() => { if (lt.isActive) { void mutations.deactivate(lt.refId) } else { void mutations.activate(lt.refId) } }}
            onDelete={() => setDeleteTarget(lt)}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <Input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Search leave types..." className="max-w-xs" />
        <Button size="sm" onClick={openCreate}><PlusIcon />New Leave Type</Button>
      </div>
      <ScrollArea className="min-h-0 flex-1"><div className="p-4 sm:p-6">{content}</div></ScrollArea>
      <LeaveTypeFormModal open={formOpen} leaveType={editing} isPending={mutations.isSaving} onOpenChange={setFormOpen} onCreate={mutations.create} onUpdate={mutations.update} />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete leave type?"
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be permanently removed."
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
