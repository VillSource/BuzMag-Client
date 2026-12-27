import { Building2Icon, PlusIcon } from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { LegalEntitySummaryResponse } from "@/api/generated/types/LegalEntitySummaryResponse"
import { LegalEntitiesTable } from "@/components/organization/legal-entities/legal-entities-table"
import { LegalEntityDetailContent } from "@/components/organization/legal-entities/legal-entity-detail-content"
import { LegalEntityFormModal } from "@/components/organization/legal-entities/legal-entity-form-modal"
import {
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { Button } from "@/components/ui/button"
import type { useOrgLegalEntityMutations } from "@/hooks/use-org-legal-entities"

export function LegalEntitiesBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: LegalEntitySummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (item: LegalEntitySummaryResponse) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onDelete: (item: LegalEntitySummaryResponse) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load legal entities"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<Building2Icon />}
        title="No legal entities found"
        description="Create your first legal entity to set up company profiles and tax branches."
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            Add legal entity
          </Button>
        }
      />
    )
  }
  return (
    <LegalEntitiesTable
      entities={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onRequestDelete={onDelete}
    />
  )
}

function LegalEntityInspectPanel({
  inspectRefId,
  detail,
  isLoadingDetail,
  isDetailError,
  mutations,
  onRefetchDetail,
  onOpenFullPage,
  onCloseInspect,
  onEdit,
  onSetDeleteTarget,
}: Readonly<{
  inspectRefId: string | null
  detail: LegalEntityDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgLegalEntityMutations>
  onRefetchDetail: () => void
  onOpenFullPage: (refId: string) => void
  onCloseInspect: () => void
  onEdit: (refId: string) => void
  onSetDeleteTarget: (t: { refId: string; label: string } | null) => void
}>) {
  const panelDesc = detail ? `${detail.code} · ${detail.countryCode}` : undefined
  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          onCloseInspect()
        }
      }}
      title={detail?.legalName ?? "Legal entity details"}
      description={panelDesc}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <LegalEntityDetailContent
        entity={detail}
        isLoading={isLoadingDetail}
        isError={isDetailError}
        isSavingProfile={mutations.isUpdatingProfile}
        onRetry={onRefetchDetail}
        onEdit={(item) => onEdit(item.refId)}
        onDelete={(item) =>
          onSetDeleteTarget({
            refId: item.refId,
            label: `${item.code} — ${item.legalName}`,
          })
        }
        onSaveProfile={mutations.updateProfile}
      />
    </OrgResponsivePanel>
  )
}

export function LegalEntitiesOverlays({
  inspectRefId,
  editRefId,
  createOpen,
  deleteTarget,
  detail,
  isLoadingDetail,
  isDetailError,
  mutations,
  onRefetchDetail,
  onOpenFullPage,
  onCloseInspect,
  onEdit,
  onCloseForm,
  onSetDeleteTarget,
  onConfirmDelete,
}: Readonly<{
  inspectRefId: string | null
  editRefId: string | null
  createOpen: boolean
  deleteTarget: { refId: string; label: string } | null
  detail: LegalEntityDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgLegalEntityMutations>
  onRefetchDetail: () => void
  onOpenFullPage: (refId: string) => void
  onCloseInspect: () => void
  onEdit: (refId: string) => void
  onCloseForm: () => void
  onSetDeleteTarget: (t: { refId: string; label: string } | null) => void
  onConfirmDelete: () => void
}>) {
  const formEntity = editRefId ? (detail ?? null) : null
  const formOpen = createOpen || Boolean(formEntity)

  return (
    <>
      <LegalEntityInspectPanel
        inspectRefId={inspectRefId}
        detail={detail}
        isLoadingDetail={isLoadingDetail}
        isDetailError={isDetailError}
        mutations={mutations}
        onRefetchDetail={onRefetchDetail}
        onOpenFullPage={onOpenFullPage}
        onCloseInspect={onCloseInspect}
        onEdit={onEdit}
        onSetDeleteTarget={onSetDeleteTarget}
      />
      <LegalEntityFormModal
        open={formOpen}
        entity={formEntity}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={(o) => {
          if (!o) {
            onCloseForm()
          }
        }}
        onCreate={mutations.createLegalEntity}
        onUpdate={mutations.updateLegalEntity}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete legal entity?"
        targetName={deleteTarget?.label ?? ""}
        description="and all associated tax branches will be soft-deleted."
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
