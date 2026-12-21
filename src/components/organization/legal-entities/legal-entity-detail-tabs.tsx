import * as React from "react"
import {
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import { TaxBranchFormModal } from "@/components/organization/legal-entities/tax-branch-form-modal"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useOrgTaxBranchMutations } from "@/hooks/use-org-legal-entities"
import {
  formatAddressSummary,
  formatOrgDate,
} from "@/lib/organization/org-api-parsers"

export { LegalEntityProfileTab } from "@/components/organization/legal-entities/legal-entity-profile-tab"

function TaxBranchRow({
  branch,
  onEdit,
  onToggle,
  onRemove,
}: {
  branch: TaxBranchResponse
  onEdit: (branch: TaxBranchResponse) => void
  onToggle: (branch: TaxBranchResponse) => void
  onRemove: (branch: TaxBranchResponse) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3 p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">
            {branch.branchCode}
          </span>
          <span className="truncate text-sm font-medium">{branch.name}</span>
          {branch.isHeadOffice && <Badge variant="outline">Head Office</Badge>}
          <OrgStatusBadge active={branch.isActive} />
        </div>
        <span className="truncate text-xs text-muted-foreground">
          {branch.intlName}
        </span>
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

export function LegalEntityBranchesTab({
  entity,
}: {
  entity: LegalEntityDetailResponse
}) {
  const mutations = useOrgTaxBranchMutations(entity.refId)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<TaxBranchResponse | null>(null)
  const [removeTarget, setRemoveTarget] =
    React.useState<TaxBranchResponse | null>(null)

  const handleConfirmRemove = async () => {
    if (!removeTarget) {
      return
    }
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
          {entity.branches.length} registered{" "}
          {entity.branches.length === 1 ? "branch" : "branches"}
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
          Add branch
        </Button>
      </div>

      {entity.branches.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No tax branches registered for this entity yet.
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
              onToggle={(b) =>
                void (b.isActive
                  ? mutations.closeBranch(b.refId)
                  : mutations.activateBranch(b.refId))
              }
              onRemove={setRemoveTarget}
            />
          ))}
        </div>
      )}

      <TaxBranchFormModal
        open={formOpen}
        branch={editing}
        isPending={mutations.isAdding || mutations.isUpdating}
        onOpenChange={setFormOpen}
        onAdd={mutations.addBranch}
        onUpdate={mutations.updateBranch}
      />

      <OrgDeleteDialog
        open={Boolean(removeTarget)}
        title="Remove tax branch?"
        targetName={
          removeTarget ? `${removeTarget.branchCode} — ${removeTarget.name}` : ""
        }
        description="will be removed from this legal entity."
        confirmLabel="Remove"
        isPending={mutations.isRemoving}
        onOpenChange={(n) => {
          if (!n) {
            setRemoveTarget(null)
          }
        }}
        onConfirm={() => void handleConfirmRemove()}
      />
    </div>
  )
}
