import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { CostCenterDetailResponse } from "@/api/generated/types/CostCenterDetailResponse"
import { CostCenterDetailContent } from "@/components/organization/cost-centers/cost-center-detail-content"
import { CostCenterFormModal } from "@/components/organization/cost-centers/cost-center-form-modal"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import type { useOrgCostCenterMutations } from "@/hooks/use-org-cost-centers"

function CostCenterInspectPanel({
  inspectRefId,
  detail,
  isLoadingDetail,
  isDetailError,
  mutations,
  onRefetchDetail,
  onCloseInspect,
  onSelectInspect,
  onOpenFullPage,
  onEdit,
  onSetDeleteTarget,
}: Readonly<{
  inspectRefId: string | null
  detail: CostCenterDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgCostCenterMutations>
  onRefetchDetail: () => void
  onCloseInspect: () => void
  onSelectInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onSetDeleteTarget: (t: { refId: string; label: string } | null) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          onCloseInspect()
        }
      }}
      title={detail?.name ?? _adminOrgT("orgUi.costCenters.inspect.title")}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <CostCenterDetailContent
        item={detail}
        isLoading={isLoadingDetail}
        isError={isDetailError}
        onRetry={onRefetchDetail}
        onEdit={(item) => onEdit(item.refId)}
        onTogglePosting={(item) => {
          if (item.isPostingBlocked) {
            void mutations.unblockPosting(item.refId)
          } else {
            void mutations.blockPosting(item.refId)
          }
        }}
        onToggleActive={(item) => {
          if (item.isActive) {
            void mutations.deactivateCostCenter(item.refId)
          } else {
            void mutations.activateCostCenter(item.refId)
          }
        }}
        onDelete={(item) =>
          onSetDeleteTarget({ refId: item.refId, label: `${item.code} — ${item.name}` })
        }
        onNavigateChild={onSelectInspect}
      />
    </OrgResponsivePanel>
  )
}

export function CostCentersOverlays({
  inspectRefId,
  editRefId,
  createOpen,
  deleteTarget,
  defaultLeRefId,
  detail,
  isLoadingDetail,
  isDetailError,
  mutations,
  onRefetchDetail,
  onCloseInspect,
  onSelectInspect,
  onOpenFullPage,
  onEdit,
  onCloseForm,
  onSetDeleteTarget,
  onConfirmDelete,
}: Readonly<{
  inspectRefId: string | null
  editRefId: string | null
  createOpen: boolean
  deleteTarget: { refId: string; label: string } | null
  defaultLeRefId: string
  detail: CostCenterDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgCostCenterMutations>
  onRefetchDetail: () => void
  onCloseInspect: () => void
  onSelectInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onCloseForm: () => void
  onSetDeleteTarget: (t: { refId: string; label: string } | null) => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const formEntity = editRefId ? (detail ?? null) : null
  return (
    <>
      <CostCenterInspectPanel
        inspectRefId={inspectRefId}
        detail={detail}
        isLoadingDetail={isLoadingDetail}
        isDetailError={isDetailError}
        mutations={mutations}
        onRefetchDetail={onRefetchDetail}
        onCloseInspect={onCloseInspect}
        onSelectInspect={onSelectInspect}
        onOpenFullPage={onOpenFullPage}
        onEdit={onEdit}
        onSetDeleteTarget={onSetDeleteTarget}
      />
      <CostCenterFormModal
        open={createOpen || Boolean(formEntity)}
        item={formEntity}
        defaultLegalEntityRefId={defaultLeRefId}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={(o) => {
          if (!o) {
            onCloseForm()
          }
        }}
        onCreate={mutations.createCostCenter}
        onUpdate={mutations.updateCostCenter}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.k8eb6a3d9e2", { defaultValue: "Delete cost center?" })}
        targetName={deleteTarget?.label ?? ""}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => {
          if (!o) {
            onSetDeleteTarget(null)
          }
        }}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}
