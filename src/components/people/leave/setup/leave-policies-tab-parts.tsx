import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  BookOpenIcon,
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"

function PolicyRow({
  pol,
  leaveTypeLabel,
  accrualTypeLabel,
  onRules,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  pol: LeavePolicyDto
  leaveTypeLabel: string
  accrualTypeLabel: string
  onRules: () => void
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{pol.code}</span>
          <span className="truncate text-sm font-semibold">{pol.name}</span>
          <OrgStatusBadge active={pol.isActive} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{leaveTypeLabel}</Badge>
          <span>{accrualTypeLabel}</span>
          <span>
            {tPeople("peopleUi.leaveSetup.policies.carryOverMaxDays", {
              days: pol.maxCarryOverDays,
            })}
          </span>
          <span>
            · {pol.entitlementRules.length} {tPeople("people.text_53ee72e03e")}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button type="button" size="xs" variant="outline" onClick={onRules}>
          <SlidersHorizontalIcon className="size-3" />
          {tPeople("people.text_0c95553b30")}
          {pol.entitlementRules.length})
        </Button>
        <OrgRowActions
          title={pol.name}
          subtitle={pol.code}
          items={[
            {
              id: "rules",
              label: tPeople("people.actions.entitlementRules"),
              icon: <SlidersHorizontalIcon />,
              onSelect: onRules,
            },
            {
              id: "edit",
              label: tPeople("people.actions.editPolicy"),
              icon: <PencilIcon />,
              onSelect: onEdit,
            },
            {
              id: "toggle",
              label: pol.isActive
                ? tPeople("people.actions.deactivate")
                : tPeople("people.actions.activate"),
              icon: pol.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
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
    </div>
  )
}

export function LeavePoliciesContent({
  isLoading,
  isError,
  items,
  leaveTypeLabelMap,
  accrualTypeLabelMap,
  onRetry,
  onCreate,
  onRules,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: LeavePolicyDto[]
  leaveTypeLabelMap: Record<string, string>
  accrualTypeLabelMap: Record<string, string>
  onRetry: () => void
  onCreate: () => void
  onRules: (policyId: string) => void
  onEdit: (policy: LeavePolicyDto) => void
  onToggle: (policy: LeavePolicyDto) => void
  onDelete: (policy: LeavePolicyDto) => void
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
        title={tPeople("people.text_78b0d8add3")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BookOpenIcon className="size-6" />}
        title={tPeople("people.text_8e31619f5c")}
        description={tPeople("people.text_1580dfa024")}
        action={
          <Button size="sm" onClick={onCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_d5d4357ab6")}{" "}
          </Button>
        }
      />
    )
  }
  return (
    <div className="divide-y rounded-xl border bg-card">
      {items.map((pol) => (
        <PolicyRow
          key={pol.refId}
          pol={pol}
          leaveTypeLabel={
            leaveTypeLabelMap[pol.leaveTypeRefId] ?? tPeople("people.text_a83a577b10")
          }
          accrualTypeLabel={getOptionLabel(accrualTypeLabelMap, pol.accrualType)}
          onRules={() => onRules(pol.refId)}
          onEdit={() => onEdit(pol)}
          onToggle={() => onToggle(pol)}
          onDelete={() => onDelete(pol)}
        />
      ))}
    </div>
  )
}
