import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import {
  OrgUnitManagerModal,
  OrgUnitMoveModal,
} from "@/components/organization/units/org-unit-action-modals"
import { OrgUnitDetailContent } from "@/components/organization/units/org-unit-detail-content"
import { OrgUnitFormModal } from "@/components/organization/units/org-unit-form-modal"
import type { useOrgUnitMutations } from "@/hooks/use-org-units"

export interface OrgUnitActionTarget {
  refId: string
  label: string
  parentRefId?: string | null
  managerRefId?: string | null
  legalEntityRefId?: string | null
}

export interface OrgUnitsHierarchyOverlaysProps {
  inspectRefId: string | null
  editRefId: string | null
  createOpen: boolean
  createParent: { parentRefId: string; legalEntityRefId: string } | null
  moveTarget: OrgUnitActionTarget | null
  managerTarget: OrgUnitActionTarget | null
  deleteTarget: OrgUnitActionTarget | null
  treeLegalEntityRefId: string
  treeNodes: OrganizationTreeNodeResponse[]
  detail: OrganizationUnitDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgUnitMutations>
  onRefetchDetail: () => void
  onCloseInspect: () => void
  onSelectInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onCloseForm: () => void
  onSetEditRefId: (refId: string) => void
  onSetMoveTarget: (target: OrgUnitActionTarget | null) => void
  onSetManagerTarget: (target: OrgUnitActionTarget | null) => void
  onSetDeleteTarget: (target: OrgUnitActionTarget | null) => void
  onConfirmDelete: () => void
}

type OrgUnitInspectPanelProps = Pick<
  OrgUnitsHierarchyOverlaysProps,
  | "inspectRefId"
  | "detail"
  | "isLoadingDetail"
  | "isDetailError"
  | "mutations"
  | "treeLegalEntityRefId"
  | "onRefetchDetail"
  | "onCloseInspect"
  | "onSelectInspect"
  | "onOpenFullPage"
  | "onSetEditRefId"
  | "onSetMoveTarget"
  | "onSetManagerTarget"
  | "onSetDeleteTarget"
>

function OrgUnitInspectPanel(props: Readonly<OrgUnitInspectPanelProps>) {
  const { inspectRefId, detail, mutations, treeLegalEntityRefId } = props
  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          props.onCloseInspect()
        }
      }}
      title={detail?.name ?? "Organization unit"}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => props.onOpenFullPage(inspectRefId) : undefined}
    >
      <OrgUnitDetailContent
        unit={detail}
        isLoading={props.isLoadingDetail}
        isError={props.isDetailError}
        onRetry={props.onRefetchDetail}
        onEdit={(item) => props.onSetEditRefId(item.refId)}
        onMove={(item) =>
          props.onSetMoveTarget({
            refId: item.refId,
            label: `${item.code} — ${item.name}`,
            parentRefId: item.parentRefId,
            legalEntityRefId: item.legalEntityRefId ?? treeLegalEntityRefId,
          })
        }
        onAssignManager={(item) =>
          props.onSetManagerTarget({
            refId: item.refId,
            label: `${item.code} — ${item.name}`,
            managerRefId: item.managerRefId,
            legalEntityRefId: item.legalEntityRefId ?? treeLegalEntityRefId,
          })
        }
        onToggleActive={(item) => {
          if (item.isActive) {
            void mutations.deactivateUnit(item.refId)
          } else {
            void mutations.activateUnit(item.refId)
          }
        }}
        onDelete={(item) =>
          props.onSetDeleteTarget({
            refId: item.refId,
            label: `${item.code} — ${item.name}`,
          })
        }
        onNavigateUnit={props.onSelectInspect}
      />
    </OrgResponsivePanel>
  )
}

function OrgUnitMoveOverlay({
  target,
  fallbackLeRefId,
  treeNodes,
  isPending,
  onClose,
  onMove,
}: Readonly<{
  target: OrgUnitActionTarget | null
  fallbackLeRefId: string
  treeNodes: OrganizationTreeNodeResponse[]
  isPending: boolean
  onClose: () => void
  onMove: (id: string, parentRefId: string | null) => Promise<unknown>
}>) {
  if (!target) {
    return null
  }
  return (
    <OrgUnitMoveModal
      open
      unitRefId={target.refId}
      unitLabel={target.label}
      currentParentRefId={target.parentRefId ?? null}
      legalEntityRefId={target.legalEntityRefId ?? fallbackLeRefId}
      treeNodes={treeNodes}
      isPending={isPending}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
        }
      }}
      onMove={onMove}
    />
  )
}

function OrgUnitManagerOverlay({
  target,
  fallbackLeRefId,
  isPending,
  onClose,
  onAssign,
}: Readonly<{
  target: OrgUnitActionTarget | null
  fallbackLeRefId: string
  isPending: boolean
  onClose: () => void
  onAssign: (id: string, managerRefId: string | null, allowExternal: boolean) => Promise<unknown>
}>) {
  if (!target) {
    return null
  }
  return (
    <OrgUnitManagerModal
      open
      unitRefId={target.refId}
      unitLabel={target.label}
      currentManagerRefId={target.managerRefId ?? null}
      legalEntityRefId={target.legalEntityRefId ?? fallbackLeRefId}
      isPending={isPending}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
        }
      }}
      onAssign={onAssign}
    />
  )
}

type OrgUnitFormOverlayProps = Pick<
  OrgUnitsHierarchyOverlaysProps,
  | "mutations"
  | "createOpen"
  | "editRefId"
  | "detail"
  | "createParent"
  | "treeLegalEntityRefId"
  | "onCloseForm"
>

function OrgUnitFormOverlay(props: Readonly<OrgUnitFormOverlayProps>) {
  const { mutations, createOpen, editRefId, detail, createParent } = props
  const editEntity = editRefId ? (detail ?? null) : null
  return (
    <OrgUnitFormModal
      open={createOpen || Boolean(editEntity)}
      unit={editEntity}
      defaultLegalEntityRefId={createParent?.legalEntityRefId ?? props.treeLegalEntityRefId}
      defaultParentRefId={createParent?.parentRefId ?? ""}
      isPending={mutations.isCreating || mutations.isUpdating}
      onOpenChange={(o) => !o && props.onCloseForm()}
      onCreate={mutations.createUnit}
      onUpdate={mutations.updateUnit}
    />
  )
}

export function OrgUnitsHierarchyOverlays(props: Readonly<OrgUnitsHierarchyOverlaysProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { mutations } = props
  return (
    <>
      <OrgUnitInspectPanel
        inspectRefId={props.inspectRefId}
        detail={props.detail}
        isLoadingDetail={props.isLoadingDetail}
        isDetailError={props.isDetailError}
        mutations={mutations}
        treeLegalEntityRefId={props.treeLegalEntityRefId}
        onRefetchDetail={props.onRefetchDetail}
        onCloseInspect={props.onCloseInspect}
        onSelectInspect={props.onSelectInspect}
        onOpenFullPage={props.onOpenFullPage}
        onSetEditRefId={props.onSetEditRefId}
        onSetMoveTarget={props.onSetMoveTarget}
        onSetManagerTarget={props.onSetManagerTarget}
        onSetDeleteTarget={props.onSetDeleteTarget}
      />
      <OrgUnitFormOverlay
        mutations={mutations}
        createOpen={props.createOpen}
        editRefId={props.editRefId}
        detail={props.detail}
        createParent={props.createParent}
        treeLegalEntityRefId={props.treeLegalEntityRefId}
        onCloseForm={props.onCloseForm}
      />
      <OrgUnitMoveOverlay
        target={props.moveTarget}
        fallbackLeRefId={props.treeLegalEntityRefId}
        treeNodes={props.treeNodes}
        isPending={mutations.isMoving}
        onClose={() => props.onSetMoveTarget(null)}
        onMove={(id, parentRefId) => mutations.moveUnit(id, { parentRefId })}
      />
      <OrgUnitManagerOverlay
        target={props.managerTarget}
        fallbackLeRefId={props.treeLegalEntityRefId}
        isPending={mutations.isAssigningManager}
        onClose={() => props.onSetManagerTarget(null)}
        onAssign={(id, managerRefId, allowExternalManager) =>
          mutations.assignManager(id, { managerRefId, allowExternalManager })
        }
      />
      <OrgDeleteDialog
        open={Boolean(props.deleteTarget)}
        title={_adminOrgT("organization.text.kc7274d2962", {
          defaultValue: "Delete organization unit?",
        })}
        targetName={props.deleteTarget?.label ?? ""}
        description="will be soft-deleted from the hierarchy."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && props.onSetDeleteTarget(null)}
        onConfirm={props.onConfirmDelete}
      />
    </>
  )
}
