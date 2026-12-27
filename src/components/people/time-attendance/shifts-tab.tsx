import * as React from "react"
import {
  CheckCircle2Icon,
  ClockIcon,
  MoonIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import {
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgPagination,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { ShiftFormModal } from "@/components/people/time-attendance/shift-form-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useShiftDefinitionMutations,
  useShiftDefinitionsQuery,
} from "@/hooks/use-people-shifts"
import {
  formatMinutesDuration,
  formatTimeShort,
} from "@/lib/people/time-attendance-helpers"

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const

function ShiftCard({
  shift,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  shift: ShiftDefinitionDto
  onEdit: (s: ShiftDefinitionDto) => void
  onToggle: (s: ShiftDefinitionDto) => void
  onDelete: (s: ShiftDefinitionDto) => void
}>) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="size-3.5 shrink-0 rounded-full ring-2 ring-background"
            style={{ backgroundColor: shift.colorHex || "#64748b" }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-muted-foreground">{shift.code}</span>
              <OrgStatusBadge active={shift.isActive} />
            </div>
            <div className="truncate text-sm font-semibold">{shift.name}</div>
          </div>
        </div>
        <OrgRowActions
          title={shift.name}
          subtitle={shift.code}
          items={[
            { id: "edit", label: "Edit shift", icon: <PencilIcon />, onSelect: () => onEdit(shift) },
            {
              id: "toggle",
              label: shift.isActive ? "Deactivate" : "Activate",
              icon: shift.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
              onSelect: () => onToggle(shift),
            },
            { id: "delete", label: "Delete", icon: <Trash2Icon />, variant: "destructive", separatorBefore: true, onSelect: () => onDelete(shift) },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="secondary" className="font-mono">
          {formatTimeShort(shift.startTime)} – {formatTimeShort(shift.endTime)}
        </Badge>
        {shift.crossesMidnight && (
          <Badge variant="outline" className="gap-1">
            <MoonIcon className="size-3" />+1d
          </Badge>
        )}
        <span className="text-muted-foreground">
          Work {formatMinutesDuration(shift.expectedWorkMinutes)} · Break {formatMinutesDuration(shift.breakMinutes)}
        </span>
      </div>
      {(shift.firstHalfEndTime || shift.secondHalfStartTime) && (
        <div className="text-[11px] text-muted-foreground">
          Half-day split: 1st ends {formatTimeShort(shift.firstHalfEndTime)} · 2nd starts {formatTimeShort(shift.secondHalfStartTime)}
        </div>
      )}
    </div>
  )
}

export function ShiftsTab() {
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
  const openCreate = () => { setEditing(null); setFormOpen(true) }

  let content: React.ReactNode
  if (query.isLoading) {
    content = (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {["a", "b", "c", "d", "e", "f"].map((k) => <Skeleton key={k} className="h-28 rounded-xl" />)}
      </div>
    )
  } else if (query.isError) {
    content = <OrgErrorState title="Could not load shift definitions" description="Check your connection or permissions and try again." onRetry={() => void query.refetch()} />
  } else if (paged.items.length === 0) {
    content = (
      <OrgEmptyState
        icon={<ClockIcon className="size-6" />}
        title="No shift definitions yet"
        description="Create your first shift to build work schedule templates and rosters."
        action={<Button size="sm" onClick={openCreate}><PlusIcon />New Shift</Button>}
      />
    )
  } else {
    content = (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {paged.items.map((shift) => (
          <ShiftCard
            key={shift.refId}
            shift={shift}
            onEdit={(s) => { setEditing(s); setFormOpen(true) }}
            onToggle={(s) => { if (s.isActive) { void mutations.deactivateShift(s.refId) } else { void mutations.activateShift(s.refId) } }}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Input value={keyword} onChange={(e) => { setKeyword(e.target.value); setPageNumber(1) }} placeholder="Search shifts by code or name..." className="w-56 sm:w-64" />
          <LabeledSelect value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPageNumber(1) }} options={STATUS_OPTIONS} emptyOptionLabel="All statuses" ariaLabel="Filter by status" className="w-36" />
        </div>
        <Button size="sm" onClick={openCreate}><PlusIcon />New Shift</Button>
      </div>
      <ScrollArea className="min-h-0 flex-1"><div className="p-4 sm:p-6">{content}</div></ScrollArea>
      <OrgPagination pageNumber={paged.pageNumber} totalPages={paged.totalPages} totalCount={paged.totalCount} itemLabel="shifts" hasPrevious={paged.hasPrevious} hasNext={paged.hasNext} onPageChange={setPageNumber} />
      <ShiftFormModal open={formOpen} shift={editing} isPending={mutations.isSaving} onOpenChange={setFormOpen} onCreate={mutations.createShift} onUpdate={mutations.updateShift} />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete shift definition?"
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be permanently removed."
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
