import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import {
  OrgUnitManagerModal,
  OrgUnitMoveModal,
} from "@/components/organization/units/org-unit-action-modals"
import { OrgUnitDetailContent } from "@/components/organization/units/org-unit-detail-content"
import { OrgUnitFormModal } from "@/components/organization/units/org-unit-form-modal"
import { Badge } from "@/components/ui/badge"
import { useOrgUnitDetailQuery, useOrgUnitMutations } from "@/hooks/use-org-units"

type OrgUnitModal = "edit" | "move" | "manager" | "delete" | null

function OrgUnitMoveManagerModals({
  unit,
  label,
  modal,
  mutations,
  onClose,
}: Readonly<{
  unit: OrganizationUnitDetailResponse | undefined
  label: string
  modal: OrgUnitModal
  mutations: ReturnType<typeof useOrgUnitMutations>
  onClose: () => void
}>) {
  const leRefId = unit?.legalEntityRefId ?? ""
  const unitId = unit?.refId ?? null
  return (
    <>
      <OrgUnitMoveModal
        open={modal === "move"}
        unitRefId={unitId}
        unitLabel={label}
        currentParentRefId={unit?.parentRefId ?? null}
        legalEntityRefId={leRefId}
        isPending={mutations.isMoving}
        onOpenChange={(o) => {
          if (!o) {
            onClose()
          }
        }}
        onMove={(id, parentRefId) => mutations.moveUnit(id, { parentRefId })}
      />
      <OrgUnitManagerModal
        open={modal === "manager"}
        unitRefId={unitId}
        unitLabel={label}
        currentManagerRefId={unit?.managerRefId ?? null}
        legalEntityRefId={leRefId}
        isPending={mutations.isAssigningManager}
        onOpenChange={(o) => {
          if (!o) {
            onClose()
          }
        }}
        onAssign={(id, managerRefId, allowExternalManager) =>
          mutations.assignManager(id, { managerRefId, allowExternalManager })
        }
      />
    </>
  )
}

function OrgUnitDetailModals({
  refId,
  unit,
  modal,
  mutations,
  onClose,
  onConfirmDelete,
}: Readonly<{
  refId: string
  unit: OrganizationUnitDetailResponse | undefined
  modal: OrgUnitModal
  mutations: ReturnType<typeof useOrgUnitMutations>
  onClose: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const label = unit ? `${unit.code} — ${unit.name}` : refId
  const closeIfFalse = (open: boolean) => {
    if (!open) {
      onClose()
    }
  }

  return (
    <>
      <OrgUnitFormModal
        open={modal === "edit"}
        unit={unit ?? null}
        isPending={mutations.isUpdating}
        onOpenChange={closeIfFalse}
        onCreate={mutations.createUnit}
        onUpdate={mutations.updateUnit}
      />
      <OrgUnitMoveManagerModals
        unit={unit}
        label={label}
        modal={modal}
        mutations={mutations}
        onClose={onClose}
      />
      <OrgDeleteDialog
        open={modal === "delete"}
        title={_adminOrgT("organization.text.kc7274d2962", {
          defaultValue: "Delete organization unit?",
        })}
        targetName={label}
        description="will be soft-deleted from the hierarchy."
        isPending={mutations.isDeleting}
        onOpenChange={closeIfFalse}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}

export function OrgUnitDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const detailQuery = useOrgUnitDetailQuery(refId)
  const mutations = useOrgUnitMutations()
  const [modal, setModal] = React.useState<OrgUnitModal>(null)

  const unit = detailQuery.data

  const handleDelete = async () => {
    try {
      await mutations.deleteUnit(refId)
      setModal(null)
      void navigate({ to: "/organization/units" })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={_adminOrgT("orgUi.units.detail.backToList")}
        onBack={() => void navigate({ to: "/organization/units" })}
        title={unit?.name ?? _adminOrgT("orgUi.units.detail.fallbackTitle")}
        subtitle={unit?.intlName}
        badges={
          unit ? (
            <>
              <Badge variant="outline" className="font-mono">
                {unit.code}
              </Badge>
              <Badge variant="secondary">{unit.type.name}</Badge>
              <OrgStatusBadge active={unit.isActive} />
            </>
          ) : undefined
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <OrgUnitDetailContent
          unit={unit}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          onEdit={() => setModal("edit")}
          onMove={() => setModal("move")}
          onAssignManager={() => setModal("manager")}
          onToggleActive={(item) => {
            if (item.isActive) {
              void mutations.deactivateUnit(item.refId)
            } else {
              void mutations.activateUnit(item.refId)
            }
          }}
          onDelete={() => setModal("delete")}
          onNavigateUnit={(childRefId) =>
            void navigate({
              to: "/organization/units/$refId",
              params: { refId: childRefId },
            })
          }
        />
      </div>
      <OrgUnitDetailModals
        refId={refId}
        unit={unit}
        modal={modal}
        mutations={mutations}
        onClose={() => setModal(null)}
        onConfirmDelete={() => void handleDelete()}
      />
    </div>
  )
}
