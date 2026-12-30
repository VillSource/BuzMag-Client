import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { OrgUnitDetailContent } from "@/components/organization/units/org-unit-detail-content"
import type { OrgUnitActionTarget } from "@/components/organization/units/org-units-hierarchy-overlays"
import type { useOrgUnitMutations } from "@/hooks/use-org-units"

export interface OrgUnitInspectPanelProps {
  inspectRefId: string | null
  detail: OrganizationUnitDetailResponse | undefined
  isLoadingDetail: boolean
  isDetailError: boolean
  mutations: ReturnType<typeof useOrgUnitMutations>
  treeLegalEntityRefId: string
  onRefetchDetail: () => void
  onCloseInspect: () => void
  onSelectInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onSetEditRefId: (refId: string) => void
  onSetMoveTarget: (target: OrgUnitActionTarget | null) => void
  onSetManagerTarget: (target: OrgUnitActionTarget | null) => void
  onSetDeleteTarget: (target: OrgUnitActionTarget | null) => void
}

export function OrgUnitInspectPanel(props: Readonly<OrgUnitInspectPanelProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { inspectRefId, detail, mutations, treeLegalEntityRefId } = props
  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          props.onCloseInspect()
        }
      }}
      title={detail?.name ?? _adminOrgT("orgUi.units.inspect.title")}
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
