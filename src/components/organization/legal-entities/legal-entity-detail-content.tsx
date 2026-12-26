import * as React from "react"
import { CalendarIcon, PencilIcon, Trash2Icon } from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { UpdateLegalEntityProfileRequest } from "@/api/generated/types/UpdateLegalEntityProfileRequest"
import {
  LegalEntityBranchesTab,
  LegalEntityProfileTab,
} from "@/components/organization/legal-entities/legal-entity-detail-tabs"
import { OrgHolidayCalendarModal } from "@/components/organization/legal-entities/org-holiday-calendar-modal"
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useHolidayCalendarDetail } from "@/hooks/use-master-data-holiday-calendars"
import { useOrgHolidayCalendarMutations } from "@/hooks/use-org-holiday-calendar"
import { formatOrgDate } from "@/lib/organization/org-api-parsers"

export interface LegalEntityDetailContentProps {
  entity: LegalEntityDetailResponse | undefined
  isLoading: boolean
  isError: boolean
  isSavingProfile: boolean
  onRetry: () => void
  onEdit: (entity: LegalEntityDetailResponse) => void
  onDelete: (entity: LegalEntityDetailResponse) => void
  onSaveProfile: (
    refId: string,
    body: UpdateLegalEntityProfileRequest
  ) => Promise<unknown>
}

function getHolidayCalendarRefId(source: unknown): string | null {
  if (!source || typeof source !== "object") return null
  const rec = source as Record<string, unknown>
  const val = rec.holidayCalendarRefId ?? rec.holidayCalendarId
  return typeof val === "string" && val.length > 0 ? val : null
}

function LegalEntityOverviewTab({
  entity,
  onEdit,
  onDelete,
}: Readonly<{
  entity: LegalEntityDetailResponse
  onEdit: (entity: LegalEntityDetailResponse) => void
  onDelete: (entity: LegalEntityDetailResponse) => void
}>) {
  const [calendarModalOpen, setCalendarModalOpen] = React.useState(false)
  const calendarMutations = useOrgHolidayCalendarMutations(entity.refId)
  const currentCalendarRefId = getHolidayCalendarRefId(entity)
  const calendarDetail = useHolidayCalendarDetail(currentCalendarRefId)
  const fiscalLabel =
    entity.fiscalYearStartMonth === null
      ? "—"
      : `Month ${entity.fiscalYearStartMonth}`
  let calendarLabel = "Not assigned"
  if (calendarDetail.data) {
    calendarLabel = `${calendarDetail.data.code} — ${calendarDetail.data.name}`
  } else if (currentCalendarRefId) {
    calendarLabel = "Assigned"
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(entity)}
          >
            <PencilIcon />
            Edit entity
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onDelete(entity)}
          >
            <Trash2Icon />
            Delete
          </Button>
        </div>
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow label="Code" value={entity.code} />
          <OrgDetailRow label="Legal name" value={entity.legalName} />
          <OrgDetailRow label="International name" value={entity.intlName} />
          <OrgDetailRow label="Country" value={entity.countryCode} />
          <OrgDetailRow label="Tax ID" value={entity.taxId} />
          <OrgDetailRow
            label="Registration number"
            value={entity.regNumber || "—"}
          />
          <OrgDetailRow label="Base currency" value={entity.baseCurrency} />
          <OrgDetailRow label="Fiscal year start" value={fiscalLabel} />
          <OrgDetailRow label="Time zone" value={entity.timeZoneId || "—"} />
          <OrgDetailRow
            label="Holiday calendar"
            value={
              <div className="flex items-center gap-2">
                <span>{calendarLabel}</span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setCalendarModalOpen(true)}
                >
                  <CalendarIcon className="size-3" />
                  {currentCalendarRefId ? "Change" : "Assign"}
                </Button>
              </div>
            }
          />
          <OrgDetailRow
            label="Created"
            value={formatOrgDate(entity.createdOnUtc)}
          />
          <OrgDetailRow
            label="Last modified"
            value={formatOrgDate(entity.lastModifiedOnUtc)}
          />
        </div>
      </div>

      <OrgHolidayCalendarModal
        open={calendarModalOpen}
        title="Legal Entity Holiday Calendar"
        description={`Set default holiday calendar for ${entity.legalName}`}
        countryCode={entity.countryCode}
        initialCalendarId={currentCalendarRefId}
        isPending={calendarMutations.isPending}
        onOpenChange={setCalendarModalOpen}
        onSave={calendarMutations.setEntityHolidayCalendar}
      />
    </ScrollArea>
  )
}

export function LegalEntityDetailContent({
  entity,
  isLoading,
  isError,
  isSavingProfile,
  onRetry,
  onEdit,
  onDelete,
  onSaveProfile,
}: Readonly<LegalEntityDetailContentProps>) {
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={8} />
  }

  if (isError || !entity) {
    return (
      <OrgErrorState
        title="Could not load legal entity"
        description="Verify your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="branches">
            Branches
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {entity.branches.length}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <LegalEntityOverviewTab
          entity={entity}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </TabsContent>
      <TabsContent value="profile" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <LegalEntityProfileTab
            key={entity.refId}
            entity={entity}
            isSaving={isSavingProfile}
            onSave={onSaveProfile}
          />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="branches" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <LegalEntityBranchesTab entity={entity} />
        </ScrollArea>
      </TabsContent>
    </Tabs>
  )
}
