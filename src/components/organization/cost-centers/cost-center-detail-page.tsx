import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { CostCenterDetailContent } from "@/components/organization/cost-centers/cost-center-detail-content"
import { CostCenterFormModal } from "@/components/organization/cost-centers/cost-center-form-modal"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { Badge } from "@/components/ui/badge"
import {
  useOrgCostCenterDetailQuery,
  useOrgCostCenterMutations,
} from "@/hooks/use-org-cost-centers"

export function CostCenterDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const detailQuery = useOrgCostCenterDetailQuery(refId)
  const mutations = useOrgCostCenterMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)

  const item = detailQuery.data

  const handleDelete = async () => {
    try {
      await mutations.deleteCostCenter(refId)
      setDeleteOpen(false)
      void navigate({ to: "/organization/cost-centers" })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={_adminOrgT("orgUi.costCenters.detail.backToList")}
        onBack={() => void navigate({ to: "/organization/cost-centers" })}
        title={item?.name ?? _adminOrgT("orgUi.costCenters.detail.fallbackTitle")}
        subtitle={item?.intlName}
        badges={
          item ? (
            <>
              <Badge variant="outline" className="font-mono">
                {item.code}
              </Badge>
              <OrgStatusBadge active={item.isActive} />
              {item.isPostingBlocked && (
                <Badge variant="destructive">
                  {_adminOrgT("organization.text.k0950f1f108", { defaultValue: "Posting blocked" })}
                </Badge>
              )}
            </>
          ) : undefined
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <CostCenterDetailContent
          item={item}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          onEdit={() => setEditOpen(true)}
          onTogglePosting={(target) => {
            if (target.isPostingBlocked) {
              void mutations.unblockPosting(target.refId)
            } else {
              void mutations.blockPosting(target.refId)
            }
          }}
          onToggleActive={(target) => {
            if (target.isActive) {
              void mutations.deactivateCostCenter(target.refId)
            } else {
              void mutations.activateCostCenter(target.refId)
            }
          }}
          onDelete={() => setDeleteOpen(true)}
          onNavigateChild={(childId) =>
            void navigate({
              to: "/organization/cost-centers/$refId",
              params: { refId: childId },
            })
          }
        />
      </div>

      <CostCenterFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mutations.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mutations.createCostCenter}
        onUpdate={mutations.updateCostCenter}
      />

      <OrgDeleteDialog
        open={deleteOpen}
        title={_adminOrgT("organization.text.k8eb6a3d9e2", { defaultValue: "Delete cost center?" })}
        targetName={item ? `${item.code} — ${item.name}` : refId}
        description="will be soft-deleted from this legal entity."
        isPending={mutations.isDeleting}
        onOpenChange={setDeleteOpen}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
