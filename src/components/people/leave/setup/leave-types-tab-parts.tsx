import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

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

export function LeaveTypesContent({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: LeaveTypeDto[]
  onRetry: () => void
  onCreate: () => void
  onEdit: (lt: LeaveTypeDto) => void
  onToggle: (lt: LeaveTypeDto) => void
  onDelete: (lt: LeaveTypeDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_68d87c0fab")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<TagIcon className="size-6" />}
        title={tPeople("people.text_1feaf41d09")}
        description={tPeople("people.text_0af2acfe9b")}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {tPeople("people.text_9c321f4add")}
          </Button>
        }
      />
    )
  }
  return (
    <div className="divide-y rounded-xl border bg-card">
      {items.map((lt) => (
        <LeaveTypeRow
          key={lt.refId}
          lt={lt}
          onEdit={() => onEdit(lt)}
          onToggle={() => onToggle(lt)}
          onDelete={() => onDelete(lt)}
        />
      ))}
    </div>
  )
}
