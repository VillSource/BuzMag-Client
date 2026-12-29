import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  CalendarIcon,
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import { OrgHolidayCalendarModal } from "@/components/organization/legal-entities/org-holiday-calendar-modal"
import { TaxBranchFormModal } from "@/components/organization/legal-entities/tax-branch-form-modal"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useOrgHolidayCalendarMutations } from "@/hooks/use-org-holiday-calendar"
import { useOrgTaxBranchMutations } from "@/hooks/use-org-legal-entities"
import { formatAddressSummary, formatOrgDate } from "@/lib/organization/org-api-parsers"

export { LegalEntityProfileTab } from "@/components/organization/legal-entities/legal-entity-profile-tab"

function getBranchHolidayCalendarRefId(branch: TaxBranchResponse | null): string | null {
  if (!branch) return null
  const rec = branch as unknown as Record<string, unknown>
  const val = rec.holidayCalendarRefId ?? rec.holidayCalendarId
  return typeof val === "string" && val.length > 0 ? val : null
}

function TaxBranchRow({
  branch,
  onEdit,
  onSetCalendar,
  onToggle,
  onRemove,
}: Readonly<{
  branch: TaxBranchResponse
  onEdit: (branch: TaxBranchResponse) => void
  onSetCalendar: (branch: TaxBranchResponse) => void
  onToggle: (branch: TaxBranchResponse) => void
  onRemove: (branch: TaxBranchResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const branchCalendarRefId = getBranchHolidayCalendarRefId(branch)
  return (
    <div className="flex items-start justify-between gap-3 p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">{branch.branchCode}</span>
          <span className="truncate text-sm font-medium">{branch.name}</span>
          {branch.isHeadOffice && (
            <Badge variant="outline">
              {_adminOrgT("organization.text.k7556e1a9f6", { defaultValue: "Head Office" })}
            </Badge>
          )}
          <OrgStatusBadge active={branch.isActive} />
          {branchCalendarRefId && (
            <Badge variant="secondary" className="text-[10px]">
              {_adminOrgT("organization.text.k01b24d48c2", { defaultValue: "Custom holidays" })}
            </Badge>
          )}
        </div>
        <span className="truncate text-xs text-muted-foreground">{branch.intlName}</span>
        <span className="text-xs text-muted-foreground">
          {formatAddressSummary(branch.address)}
        </span>
        <span className="text-[11px] text-muted-foreground">
          Registered: {formatOrgDate(branch.registeredDate)}
          {branch.closedDate ? ` · Closed: ${formatOrgDate(branch.closedDate)}` : ""}
        </span>
      </div>
      <OrgRowActions
        title={branch.name}
        subtitle={`Branch ${branch.branchCode}`}
        items={[
          {
            id: "edit",
            label: "Edit branch",
            icon: <PencilIcon />,
            onSelect: () => onEdit(branch),
          },
          {
            id: "holiday-calendar",
            label: "Set holiday calendar",
            icon: <CalendarIcon />,
            onSelect: () => onSetCalendar(branch),
          },
          {
            id: "toggle",
            label: branch.isActive ? "Close branch" : "Re-activate branch",
            icon: branch.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
            onSelect: () => onToggle(branch),
          },
          {
            id: "remove",
            label: "Remove branch",
            icon: <Trash2Icon />,
            variant: "destructive",
            separatorBefore: true,
            onSelect: () => onRemove(branch),
          },
        ]}
      />
    </div>
  )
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
            ? `Override holiday calendar for ${calendarBranch.name} (leave empty to inherit legal entity)`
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
        confirmLabel="Remove"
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
          {entity.branches.length} registered {entity.branches.length === 1 ? "branch" : "branches"}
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
