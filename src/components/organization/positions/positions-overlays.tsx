import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { PositionDetailResponse } from "@/api/generated/types/PositionDetailResponse"
import { PositionDetailContent } from "@/components/organization/positions/position-detail-content"
import { PositionFormModal } from "@/components/organization/positions/position-form-modal"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import type { useOrgPositionMutations } from "@/hooks/use-org-positions"

function PositionInspectPanel({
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
  detail: PositionDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgPositionMutations>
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
      title={detail?.title ?? _adminOrgT("orgUi.positions.inspect.title")}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <PositionDetailContent
        item={detail}
        isLoading={isLoadingDetail}
        isError={isDetailError}
        onRetry={onRefetchDetail}
        onEdit={(item) => onEdit(item.refId)}
        onToggleActive={(item) => {
          if (item.isActive) {
            void mutations.deactivatePosition(item.refId)
          } else {
            void mutations.activatePosition(item.refId)
          }
        }}
        onDelete={(item) =>
          onSetDeleteTarget({ refId: item.refId, label: `${item.code} — ${item.title}` })
        }
        onNavigatePosition={onSelectInspect}
      />
    </OrgResponsivePanel>
  )
}

export function PositionsOverlays({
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
  detail: PositionDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgPositionMutations>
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
      <PositionInspectPanel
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
      <PositionFormModal
        open={createOpen || Boolean(formEntity)}
        item={formEntity}
        defaultLegalEntityRefId={defaultLeRefId}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={(o) => {
          if (!o) {
            onCloseForm()
          }
        }}
        onCreate={mutations.createPosition}
        onUpdate={mutations.updatePosition}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.kbec1c18b72", { defaultValue: "Delete position?" })}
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
