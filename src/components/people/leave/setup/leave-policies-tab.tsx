import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { LeaveEntitlementRulesEditor } from "@/components/people/leave/setup/leave-entitlement-rules-editor"
import { LeavePoliciesContent } from "@/components/people/leave/setup/leave-policies-tab-parts"
import { LeavePolicyFormModal } from "@/components/people/leave/setup/leave-policy-form-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useAccrualTypeOptions, useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"
import {
  useLeavePoliciesQuery,
  useLeavePolicyMutations,
  useLeaveTypesQuery,
} from "@/hooks/use-people-leave-setup"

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
  const items = query.paged.items
  const activeRulesPolicy = items.find((p) => p.refId === rulesPolicyId) ?? null
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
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
        <div className="p-4 sm:p-6">
          <LeavePoliciesContent
            isLoading={query.isLoading}
            isError={query.isError}
            items={items}
            leaveTypeLabelMap={leaveTypeLookup.labelMap}
            accrualTypeLabelMap={accrualTypes.labelMap}
            onRetry={() => void query.refetch()}
            onCreate={openCreate}
            onRules={setRulesPolicyId}
            onEdit={(pol) => {
              setEditing(pol)
              setFormOpen(true)
            }}
            onToggle={(pol) => {
              if (pol.isActive) {
                void mutations.deactivate(pol.refId)
              } else {
                void mutations.activate(pol.refId)
              }
            }}
            onDelete={setDeleteTarget}
          />
        </div>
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
