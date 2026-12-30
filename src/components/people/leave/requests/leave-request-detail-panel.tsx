import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  OrgDetailSkeleton,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import {
  RequestDetailBody,
  type LeaveRequestDetailPanelProps,
} from "@/components/people/leave/requests/leave-request-detail-body"

function DetailPanelViewport(props: Readonly<LeaveRequestDetailPanelProps>) {
  const { t } = useTranslation()
  const { request, isLoading, isError, onRetry } = props
  if (isLoading && !request) return <OrgDetailSkeleton tabs={1} rows={7} />
  if (isError && !request) {
    return (
      <OrgErrorState
        title={t("people.text_bb2e9f4bd8")}
        description={t("people.text_624fb210c9")}
        onRetry={onRetry ?? (() => {})}
      />
    )
  }
  if (!request) return null
  return <RequestDetailBody {...props} request={request} />
}

export function LeaveRequestDetailPanel(props: Readonly<LeaveRequestDetailPanelProps>) {
  const { t } = useTranslation()
  const { open, request, workerName } = props
  return (
    <OrgResponsivePanel
      open={open}
      onOpenChange={props.onOpenChange}
      title={request?.requestNo ?? t("peopleUi.leaveRequests.detailTitle")}
      description={workerName ?? request?.employeeRefId}
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <DetailPanelViewport {...props} />
    </OrgResponsivePanel>
  )
}
