import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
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
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { LeaveEntitlementRulesEditor } from "@/components/people/leave/setup/leave-entitlement-rules-editor"
import { LeavePolicyFormModal } from "@/components/people/leave/setup/leave-policy-form-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useAccrualTypeOptions, useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"
import {
  useLeavePoliciesQuery,
  useLeavePolicyMutations,
  useLeaveTypesQuery,
} from "@/hooks/use-people-leave-setup"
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

function LeavePolicyOverlays({
  activeRulesPolicy,
  formOpen,
  editing,
  deleteTarget,
  leaveTypes,
  mutations,
  onRulesOpenChange,
  onFormOpenChange,
  onDeleteOpenChange,
  onDelete,
}: Readonly<{
  activeRulesPolicy: LeavePolicyDto | null
  formOpen: boolean
  editing: LeavePolicyDto | null
  deleteTarget: LeavePolicyDto | null
  leaveTypes: ReturnType<typeof useLeaveTypesQuery>["paged"]["items"]
  mutations: ReturnType<typeof useLeavePolicyMutations>
  onRulesOpenChange: (open: boolean) => void
  onFormOpenChange: (open: boolean) => void
  onDeleteOpenChange: (open: boolean) => void
  onDelete: () => Promise<void>
}>) {
  const { t } = useTranslation()
  return (
    <>
      <OrgResponsivePanel
        open={Boolean(activeRulesPolicy)}
        onOpenChange={onRulesOpenChange}
        title={activeRulesPolicy?.name ?? t("people.actions.entitlementRules")}
        description={activeRulesPolicy?.code}
        desktopMaxWidthClass="sm:max-w-xl"
      >
        <ScrollArea className="min-h-0 flex-1">
          <div className="p-4">
            {activeRulesPolicy && (
              <LeaveEntitlementRulesEditor
                key={`${activeRulesPolicy.refId}-${JSON.stringify(activeRulesPolicy.entitlementRules)}`}
                policy={activeRulesPolicy}
                isSaving={mutations.isSavingRules}
                onSave={(rules) => mutations.replaceRules(activeRulesPolicy.refId, rules)}
              />
            )}
          </div>
        </ScrollArea>
      </OrgResponsivePanel>
      <LeavePolicyFormModal
        open={formOpen}
        policy={editing}
        leaveTypes={leaveTypes}
        isPending={mutations.isSaving}
        onOpenChange={onFormOpenChange}
        onCreate={mutations.create}
        onUpdate={mutations.update}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={t("people.text_ca7b1ab3af")}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description={t("people.text_4fcc0b44e3")}
        isPending={mutations.isDeleting}
        onOpenChange={onDeleteOpenChange}
        onConfirm={onDelete}
      />
    </>
  )
}

export function LeavePoliciesTab() {
  const { t: tPeople } = useTranslation()

  const [keyword, setKeyword] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeavePolicyDto | null>(null)
  const [rulesPolicyId, setRulesPolicyId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeavePolicyDto | null>(null)

  const query = useLeavePoliciesQuery({ keyword: useDebouncedValue(keyword, 250) })
  const leaveTypesQuery = useLeaveTypesQuery({ isActive: true })
  const leaveTypeLookup = useLeaveTypeLookupOptions()
  const accrualTypes = useAccrualTypeOptions()
  const mutations = useLeavePolicyMutations()
  const items = query.paged.items,
    activeRulesPolicy = items.find((p) => p.refId === rulesPolicyId) ?? null
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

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
        title={tPeople("people.text_78b0d8add3")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={() => void query.refetch()}
      />
    )
  } else if (items.length === 0) {
    content = (
      <OrgEmptyState
        icon={<BookOpenIcon className="size-6" />}
        title={tPeople("people.text_8e31619f5c")}
        description={tPeople("people.text_1580dfa024")}
        action={
          <Button size="sm" onClick={openCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_d5d4357ab6")}{" "}
          </Button>
        }
      />
    )
  } else {
    content = (
      <div className="divide-y rounded-xl border bg-card">
        {items.map((pol) => (
          <PolicyRow
            key={pol.refId}
            pol={pol}
            leaveTypeLabel={
              leaveTypeLookup.labelMap[pol.leaveTypeRefId] ?? tPeople("people.text_a83a577b10")
            }
            accrualTypeLabel={getOptionLabel(accrualTypes.labelMap, pol.accrualType)}
            onRules={() => setRulesPolicyId(pol.refId)}
            onEdit={() => {
              setEditing(pol)
              setFormOpen(true)
            }}
            onToggle={() => {
              if (pol.isActive) {
                void mutations.deactivate(pol.refId)
              } else {
                void mutations.activate(pol.refId)
              }
            }}
            onDelete={() => setDeleteTarget(pol)}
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
          placeholder={tPeople("people.text_06a300e09c")}
          className="max-w-xs"
        />
        <Button size="sm" onClick={openCreate}>
          <PlusIcon />
          {tPeople("people.text_d5d4357ab6")}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">{content}</div>
      </ScrollArea>
      <LeavePolicyOverlays
        activeRulesPolicy={activeRulesPolicy}
        formOpen={formOpen}
        editing={editing}
        deleteTarget={deleteTarget}
        leaveTypes={leaveTypesQuery.paged.items}
        mutations={mutations}
        onRulesOpenChange={(open) => !open && setRulesPolicyId(null)}
        onFormOpenChange={setFormOpen}
        onDeleteOpenChange={(open) => !open && setDeleteTarget(null)}
        onDelete={async () => {
          if (!deleteTarget) return
          await mutations.remove(deleteTarget.refId)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
