import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import {
  LeaveRequestsListBody,
  LeaveRequestsToolbar,
} from "@/components/people/leave/requests/leave-requests-parts"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

export interface LeaveRequestLookups {
  workerOptions: UnifiedOptionItemDto[]
  workerNameById: Map<string, string>
  leaveTypes: Array<{ refId: string } & Record<string, unknown>>
  leaveTypeOptions: Array<{ value: string; label: string }>
  leaveTypeNameById: Map<string, string>
  statusOptions: UnifiedOptionItemDto[]
  statusLabels: Record<string, string>
}

export function LeaveRequestsWorkspaceBody(
  props: Readonly<{
    isMobile: boolean
    statusFilter: string
    employeeFilter: string | null
    leaveTypeFilter: string | null
    dateRange: { fromDate: string; toDate: string }
    lookups: LeaveRequestLookups
    items: LeaveRequestDto[]
    isLoading: boolean
    isError: boolean
    error: unknown
    pageNumber: number
    totalPages: number
    totalCount: number
    hasPrevious: boolean
    hasNext: boolean
    onStatusChange: (value: string) => void
    onEmployeeChange: (value: string | null) => void
    onLeaveTypeChange: (value: string | null) => void
    onDateRangeChange: (value: { fromDate: string; toDate: string }) => void
    onRetry: () => void
    onCreate: () => void
    onSelect: (id: string) => void
    onPageChange: (page: number) => void
    overlays: React.ReactNode
  }>
) {
  const { t } = useTranslation()
  return (
    <>
      <OrgPageHeader
        title={t("people.text_8ddb8c0be1")}
        description={t("people.text_31ab3cd0a4")}
        count={props.totalCount}
        action={
          <Button size="sm" onClick={props.onCreate}>
            {t("people.text_a3a2cf5d42")}
          </Button>
        }
      />
      <LeaveRequestsToolbar
        isMobile={props.isMobile}
        statusFilter={props.statusFilter}
        employeeFilter={props.employeeFilter}
        leaveTypeFilter={props.leaveTypeFilter}
        dateRange={props.dateRange}
        workerOptions={props.lookups.workerOptions}
        leaveTypeOptions={props.lookups.leaveTypeOptions}
        statusOptions={props.lookups.statusOptions}
        onStatusChange={props.onStatusChange}
        onEmployeeChange={props.onEmployeeChange}
        onLeaveTypeChange={props.onLeaveTypeChange}
        onDateRangeChange={props.onDateRangeChange}
        onCreate={props.onCreate}
      />
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <LeaveRequestsListBody
            items={props.items}
            isLoading={props.isLoading}
            isError={props.isError}
            error={props.error}
            workerNameById={props.lookups.workerNameById}
            leaveTypeNameById={props.lookups.leaveTypeNameById}
            statusLabels={props.lookups.statusLabels}
            onRetry={props.onRetry}
            onCreate={props.onCreate}
            onSelect={props.onSelect}
          />
        </div>
      </ScrollArea>
      <OrgPagination
        pageNumber={props.pageNumber}
        totalPages={props.totalPages}
        totalCount={props.totalCount}
        itemLabel={t("people.text_54faec366d")}
        hasPrevious={props.hasPrevious}
        hasNext={props.hasNext}
        onPageChange={props.onPageChange}
      />
      {props.overlays}
    </>
  )
}
