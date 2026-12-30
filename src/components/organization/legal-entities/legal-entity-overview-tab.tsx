import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CalendarIcon, PencilIcon, Trash2Icon } from "lucide-react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import { OrgHolidayCalendarModal } from "@/components/organization/legal-entities/org-holiday-calendar-modal"
import { OrgDetailRow } from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useHolidayCalendarDetail } from "@/hooks/use-master-data-holiday-calendars"
import { useOrgHolidayCalendarMutations } from "@/hooks/use-org-holiday-calendar"
import { formatOrgDate } from "@/lib/organization/org-api-parsers"

function getHolidayCalendarRefId(source: unknown): string | null {
  if (!source || typeof source !== "object") return null
  const rec = source as Record<string, unknown>
  const val = rec.holidayCalendarRefId ?? rec.holidayCalendarId
  return typeof val === "string" && val.length > 0 ? val : null
}

function LegalEntityOverviewRows({
  entity,
  fiscalLabel,
  calendarLabel,
  hasCalendar,
  onOpenCalendarModal,
}: Readonly<{
  entity: LegalEntityDetailResponse
  fiscalLabel: string
  calendarLabel: string
  hasCalendar: boolean
  onOpenCalendarModal: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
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
            <Button type="button" size="xs" variant="outline" onClick={onOpenCalendarModal}>
              <CalendarIcon className="size-3" />
              {hasCalendar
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
  )
}

export function LegalEntityOverviewTab({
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
    entity.fiscalYearStartMonth === null
      ? "—"
      : _adminOrgT("orgUi.legalEntities.detail.fiscalMonthValue", {
          month: entity.fiscalYearStartMonth,
        })
  let calendarLabel = _adminOrgT("orgUi.shared.notAssigned")
  if (calendarDetail.data) {
    calendarLabel = `${calendarDetail.data.code} — ${calendarDetail.data.name}`
  } else if (currentCalendarRefId) {
    calendarLabel = _adminOrgT("orgUi.shared.assigned")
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
        <LegalEntityOverviewRows
          entity={entity}
          fiscalLabel={fiscalLabel}
          calendarLabel={calendarLabel}
          hasCalendar={Boolean(currentCalendarRefId)}
          onOpenCalendarModal={() => setCalendarModalOpen(true)}
        />
      </div>

      <OrgHolidayCalendarModal
        open={calendarModalOpen}
        title={_adminOrgT("organization.text.k0cef9f07b5", {
          defaultValue: "Legal Entity Holiday Calendar",
        })}
        description={_adminOrgT("orgUi.legalEntities.holidayCalendar.modalDescription", {
          legalName: entity.legalName,
        })}
        countryCode={entity.countryCode}
        initialCalendarId={currentCalendarRefId}
        isPending={calendarMutations.isPending}
        onOpenChange={setCalendarModalOpen}
        onSave={calendarMutations.setEntityHolidayCalendar}
      />
    </ScrollArea>
  )
}
