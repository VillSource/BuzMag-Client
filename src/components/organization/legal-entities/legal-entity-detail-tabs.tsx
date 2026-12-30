import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import { OrgHolidayCalendarModal } from "@/components/organization/legal-entities/org-holiday-calendar-modal"
import { TaxBranchFormModal } from "@/components/organization/legal-entities/tax-branch-form-modal"
import { TaxBranchRow } from "@/components/organization/legal-entities/tax-branch-row"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"
import { useOrgHolidayCalendarMutations } from "@/hooks/use-org-holiday-calendar"
import { useOrgTaxBranchMutations } from "@/hooks/use-org-legal-entities"

export { LegalEntityProfileTab } from "@/components/organization/legal-entities/legal-entity-profile-tab"

function getBranchHolidayCalendarRefId(branch: TaxBranchResponse | null): string | null {
  if (!branch) return null
  const rec = branch as unknown as Record<string, unknown>
  const val = rec.holidayCalendarRefId ?? rec.holidayCalendarId
  return typeof val === "string" && val.length > 0 ? val : null
}

function BranchOverlays({
  entity,
  formOpen,
  editing,
  calendarBranch,
  removeTarget,
  mutations,
  calendarMutations,
  onFormOpenChange,
  onClearCalendarBranch,
  onClearRemoveTarget,
  onConfirmRemove,
}: Readonly<{
  entity: LegalEntityDetailResponse
  formOpen: boolean
  editing: TaxBranchResponse | null
  calendarBranch: TaxBranchResponse | null
  removeTarget: TaxBranchResponse | null
  mutations: ReturnType<typeof useOrgTaxBranchMutations>
  calendarMutations: ReturnType<typeof useOrgHolidayCalendarMutations>
  onFormOpenChange: (open: boolean) => void
  onClearCalendarBranch: () => void
  onClearRemoveTarget: () => void
  onConfirmRemove: () => Promise<void>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <TaxBranchFormModal
        open={formOpen}
        branch={editing}
        isPending={mutations.isAdding || mutations.isUpdating}
        onOpenChange={onFormOpenChange}
        onAdd={mutations.addBranch}
        onUpdate={mutations.updateBranch}
      />
      <OrgHolidayCalendarModal
        open={Boolean(calendarBranch)}
        title={_adminOrgT("organization.text.kc0b54e56a5", {
          defaultValue: "Tax Branch Holiday Calendar",
        })}
        description={
          calendarBranch
            ? _adminOrgT("orgUi.legalEntities.taxBranches.holidayCalendar.modalDescription", {
                branchName: calendarBranch.name,
              })
            : ""
        }
        countryCode={entity.countryCode}
        initialCalendarId={getBranchHolidayCalendarRefId(calendarBranch)}
        isPending={calendarMutations.isPending}
        onOpenChange={(n) => !n && onClearCalendarBranch()}
        onSave={async (calendarId) => {
          if (!calendarBranch) return
          await calendarMutations.setBranchHolidayCalendar(calendarBranch.refId, calendarId)
        }}
      />
      <OrgDeleteDialog
        open={Boolean(removeTarget)}
        title={_adminOrgT("organization.text.k5a25f73ad8", { defaultValue: "Remove tax branch?" })}
        targetName={removeTarget ? `${removeTarget.branchCode} — ${removeTarget.name}` : ""}
        description="will be removed from this legal entity."
        confirmLabel={_adminOrgT("orgUi.shared.remove")}
        isPending={mutations.isRemoving}
        onOpenChange={(n) => !n && onClearRemoveTarget()}
        onConfirm={() => void onConfirmRemove()}
      />
    </>
  )
}

export function LegalEntityBranchesTab({
  entity,
}: Readonly<{
  entity: LegalEntityDetailResponse
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const mutations = useOrgTaxBranchMutations(entity.refId)
  const calendarMutations = useOrgHolidayCalendarMutations(entity.refId)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<TaxBranchResponse | null>(null)
  const [calendarBranch, setCalendarBranch] = React.useState<TaxBranchResponse | null>(null)
  const [removeTarget, setRemoveTarget] = React.useState<TaxBranchResponse | null>(null)

  const handleConfirmRemove = async () => {
    if (!removeTarget) return
    try {
      await mutations.removeBranch(removeTarget.refId)
      setRemoveTarget(null)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {_adminOrgT(
            entity.branches.length === 1
              ? "orgUi.legalEntities.taxBranches.list.registeredCountOne"
              : "orgUi.legalEntities.taxBranches.list.registeredCountOther",
            { count: entity.branches.length }
          )}
        </span>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          <PlusIcon />
          {_adminOrgT("organization.text.ke25a5e29f0", { defaultValue: "Add branch" })}
        </Button>
      </div>
      {entity.branches.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {_adminOrgT("organization.text.kfbebb1801e", {
            defaultValue: "No tax branches registered for this entity yet.",
          })}
        </p>
      ) : (
        <div className="flex flex-col divide-y rounded-lg border">
          {entity.branches.map((branch) => (
            <TaxBranchRow
              key={branch.refId}
              branch={branch}
              onEdit={(b) => {
                setEditing(b)
                setFormOpen(true)
              }}
              onSetCalendar={setCalendarBranch}
              onToggle={(b) => {
                if (b.isActive) {
                  void mutations.closeBranch(b.refId)
                } else {
                  void mutations.activateBranch(b.refId)
                }
              }}
              onRemove={setRemoveTarget}
            />
          ))}
        </div>
      )}
      <BranchOverlays
        entity={entity}
        formOpen={formOpen}
        editing={editing}
        calendarBranch={calendarBranch}
        removeTarget={removeTarget}
        mutations={mutations}
        calendarMutations={calendarMutations}
        onFormOpenChange={setFormOpen}
        onClearCalendarBranch={() => setCalendarBranch(null)}
        onClearRemoveTarget={() => setRemoveTarget(null)}
        onConfirmRemove={handleConfirmRemove}
      />
    </div>
  )
}
