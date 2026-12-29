import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
import { useLeaveTypeMutations, useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"

const TAG_KEYS: Record<string, string> = {
  "Full Day": "fullDay",
  "Half Day": "halfDay",
  Hourly: "hourly",
  "Negative OK": "negative",
}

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
  const { t: tPeople } = useTranslation()

  const tags = collectLeaveTypeTags(lt)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{lt.code}</span>
          <span className="truncate text-sm font-semibold">{lt.name}</span>
          <OrgStatusBadge active={lt.isActive} />
          <Badge variant={lt.isPaid ? "secondary" : "outline"}>
            {lt.isPaid ? tPeople("people.actions.paid") : tPeople("people.actions.unpaid")}
          </Badge>
          {lt.isCompOff && <Badge variant="outline">{tPeople("people.text_ed2a852e10")}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tPeople(`people.actions.${TAG_KEYS[tag]}`)}
            </Badge>
          ))}
          {lt.requiresAttachment && (
            <Badge variant="outline" className="gap-1">
              <PaperclipIcon className="size-2.5" />
              {tPeople("people.text_ccd1f81b28")}
            </Badge>
          )}
        </div>
      </div>
      <OrgRowActions
        title={lt.name}
        subtitle={lt.code}
        items={[
          {
            id: "edit",
            label: tPeople("people.actions.editLeaveType"),
            icon: <PencilIcon />,
            onSelect: onEdit,
          },
          {
            id: "toggle",
            label: lt.isActive
              ? tPeople("people.actions.deactivate")
              : tPeople("people.actions.activate"),
            icon: lt.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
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

export function LeaveTypesTab() {
  const { t: tPeople } = useTranslation()

  const [keyword, setKeyword] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeaveTypeDto | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeaveTypeDto | null>(null)

  const query = useLeaveTypesQuery({ keyword: useDebouncedValue(keyword, 250) })
  const mutations = useLeaveTypeMutations()
  const items = query.paged.items
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  let content: React.ReactNode
  if (query.isLoading) {
    content = (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  } else if (query.isError) {
    content = (
      <OrgErrorState
        title={tPeople("people.text_68d87c0fab")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={() => void query.refetch()}
      />
    )
  } else if (items.length === 0) {
    content = (
      <OrgEmptyState
        icon={<TagIcon className="size-6" />}
        title={tPeople("people.text_1feaf41d09")}
        description={tPeople("people.text_0af2acfe9b")}
        action={
          <Button size="sm" onClick={openCreate}>
            <PlusIcon />
            {tPeople("people.text_9c321f4add")}
          </Button>
        }
      />
    )
  } else {
    content = (
      <div className="divide-y rounded-xl border bg-card">
        {items.map((lt) => (
          <LeaveTypeRow
            key={lt.refId}
            lt={lt}
            onEdit={() => {
              setEditing(lt)
              setFormOpen(true)
            }}
            onToggle={() => {
              if (lt.isActive) {
                void mutations.deactivate(lt.refId)
              } else {
                void mutations.activate(lt.refId)
              }
            }}
            onDelete={() => setDeleteTarget(lt)}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <Input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={tPeople("people.text_80c41a7487")}
          className="max-w-xs"
        />
        <Button size="sm" onClick={openCreate}>
          <PlusIcon />
          {tPeople("people.text_9c321f4add")}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">{content}</div>
      </ScrollArea>
      <LeaveTypeFormModal
        open={formOpen}
        leaveType={editing}
        isPending={mutations.isSaving}
        onOpenChange={setFormOpen}
        onCreate={mutations.create}
        onUpdate={mutations.update}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={tPeople("people.text_f7898bf10d")}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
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
