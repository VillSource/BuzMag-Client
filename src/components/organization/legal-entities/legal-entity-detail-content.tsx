import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  onSaveProfile: (refId: string, body: UpdateLegalEntityProfileRequest) => Promise<unknown>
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [calendarModalOpen, setCalendarModalOpen] = React.useState(false)
  const calendarMutations = useOrgHolidayCalendarMutations(entity.refId)
  const currentCalendarRefId = getHolidayCalendarRefId(entity)
  const calendarDetail = useHolidayCalendarDetail(currentCalendarRefId)
  const fiscalLabel =
    entity.fiscalYearStartMonth === null ? "—" : `Month ${entity.fiscalYearStartMonth}`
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
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(entity)}>
            <PencilIcon />
            {_adminOrgT("organization.text.kd65f7a75b6", { defaultValue: "Edit entity" })}
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(entity)}>
            <Trash2Icon />
            {_adminOrgT("organization.text.kf6fdbe48dc", { defaultValue: "Delete" })}
          </Button>
        </div>
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={_adminOrgT("organization.text.kadac69379a", { defaultValue: "Code" })}
            value={entity.code}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k15cd2be014", { defaultValue: "Legal name" })}
            value={entity.legalName}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kb35e18a069", {
              defaultValue: "International name",
            })}
            value={entity.intlName}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kd523ebbd10", { defaultValue: "Country" })}
            value={entity.countryCode}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k9d99f5224d", { defaultValue: "Tax ID" })}
            value={entity.taxId}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k7a32b8a83b", {
              defaultValue: "Registration number",
            })}
            value={entity.regNumber || "—"}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kb952414740", { defaultValue: "Base currency" })}
            value={entity.baseCurrency}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k5fa1717544", {
              defaultValue: "Fiscal year start",
            })}
            value={fiscalLabel}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.keea79afd83", { defaultValue: "Time zone" })}
            value={entity.timeZoneId || "—"}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k456bed2652", {
              defaultValue: "Holiday calendar",
            })}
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
                  {currentCalendarRefId
                    ? _adminOrgT("organization.text.k64fbd995d3", { defaultValue: "Change" })
                    : _adminOrgT("organization.text.k2444928438", { defaultValue: "Assign" })}
                </Button>
              </div>
            }
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kaccf40c89b", { defaultValue: "Created" })}
            value={formatOrgDate(entity.createdOnUtc)}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k42a3d4a573", { defaultValue: "Last modified" })}
            value={formatOrgDate(entity.lastModifiedOnUtc)}
          />
        </div>
      </div>

      <OrgHolidayCalendarModal
        open={calendarModalOpen}
        title={_adminOrgT("organization.text.k0cef9f07b5", {
          defaultValue: "Legal Entity Holiday Calendar",
        })}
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={8} />
  }

  if (isError || !entity) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.ka7b2d2f38b", {
          defaultValue: "Could not load legal entity",
        })}
        description={_adminOrgT("organization.text.k04b28b8b42", {
          defaultValue: "Verify your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">
            {_adminOrgT("organization.text.k0efc2e6be4", { defaultValue: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="profile">
            {_adminOrgT("organization.text.kff4fc0276e", { defaultValue: "Profile" })}
          </TabsTrigger>
          <TabsTrigger value="branches">
            {_adminOrgT("organization.text.kf578227926", { defaultValue: "Branches" })}
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {entity.branches.length}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <LegalEntityOverviewTab entity={entity} onEdit={onEdit} onDelete={onDelete} />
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
