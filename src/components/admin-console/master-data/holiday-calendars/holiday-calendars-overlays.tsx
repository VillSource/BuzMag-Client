import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { HolidayCalendarFormModal } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-form-modal"
import { HolidayCloneYearModal } from "@/components/admin-console/master-data/holiday-calendars/holiday-clone-year-modal"
import { HolidayEntryFormModal } from "@/components/admin-console/master-data/holiday-calendars/holiday-entry-form-modal"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import type { useHolidayCalendarMutations } from "@/hooks/use-master-data-holiday-calendars"

export interface HolidayCalendarsOverlaysProps {
  selectedCalendar: HolidayCalendarSummaryDto | null
  activeCalendarId: string | null
  year: number
  formOpen: boolean
  editingCal: HolidayCalendarSummaryDto | null
  deleteCalTarget: HolidayCalendarSummaryDto | null
  entryModalOpen: boolean
  editingEntry: HolidayEntryDto | null
  defaultEntryDate?: string
  deleteEntryTarget: HolidayEntryDto | null
  cloneOpen: boolean
  mutations: ReturnType<typeof useHolidayCalendarMutations>
  onFormOpenChange: (open: boolean) => void
  onClearDeleteCal: () => void
  onEntryModalOpenChange: (open: boolean) => void
  onClearDeleteEntry: () => void
  onCloneOpenChange: (open: boolean) => void
}

export function HolidayCalendarsOverlays(props: Readonly<HolidayCalendarsOverlaysProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { mutations, activeCalendarId, selectedCalendar } = props

  return (
    <>
      <HolidayCalendarFormModal
        open={props.formOpen}
        calendar={props.editingCal}
        isPending={mutations.create.isPending || mutations.update.isPending}
        onOpenChange={props.onFormOpenChange}
        onCreate={(body) => mutations.create.mutateAsync({ body })}
        onUpdate={(refId, body) => mutations.update.mutateAsync({ path: { refId }, body })}
      />

      <HolidayEntryFormModal
        open={props.entryModalOpen}
        entry={props.editingEntry}
        defaultDate={props.defaultEntryDate}
        defaultYear={props.year}
        isPending={mutations.upsertEntry.isPending}
        onOpenChange={props.onEntryModalOpenChange}
        onSave={async (body) => {
          if (!activeCalendarId) {
            return
          }
          await mutations.upsertEntry.mutateAsync({
            path: { refId: activeCalendarId },
            body,
          })
        }}
      />

      {selectedCalendar && (
        <HolidayCloneYearModal
          open={props.cloneOpen}
          sourceCalendarId={selectedCalendar.refId}
          sourceCalendarLabel={`${selectedCalendar.code} — ${selectedCalendar.name}`}
          sourceYear={props.year}
          isPending={mutations.cloneYear.isPending}
          onOpenChange={props.onCloneOpenChange}
          onClone={(body) =>
            mutations.cloneYear.mutateAsync({
              path: { refId: selectedCalendar.refId },
              body,
            })
          }
        />
      )}

      <AdminDeleteDialog
        open={Boolean(props.deleteCalTarget)}
        title={_adminOrgT("adminConsole.text.k66b28d2576", {
          defaultValue: "Delete holiday calendar?",
        })}
        targetName={
          props.deleteCalTarget
            ? `${props.deleteCalTarget.code} — ${props.deleteCalTarget.name}`
            : ""
        }
        description="will be permanently removed along with its holiday entries."
        isPending={mutations.remove.isPending}
        onOpenChange={(open) => !open && props.onClearDeleteCal()}
        onConfirm={async () => {
          if (!props.deleteCalTarget) {
            return
          }
          await mutations.remove.mutateAsync({
            path: { refId: props.deleteCalTarget.refId },
          })
          props.onClearDeleteCal()
        }}
      />

      <AdminDeleteDialog
        open={Boolean(props.deleteEntryTarget)}
        title={_adminOrgT("adminConsole.text.k5d6815a8dd", {
          defaultValue: "Remove holiday entry?",
        })}
        targetName={props.deleteEntryTarget?.name ?? ""}
        description="will be removed from this calendar."
        isPending={mutations.removeEntry.isPending}
        onOpenChange={(open) => !open && props.onClearDeleteEntry()}
        onConfirm={async () => {
          if (!props.deleteEntryTarget || !activeCalendarId) {
            return
          }
          await mutations.removeEntry.mutateAsync({
            path: {
              refId: activeCalendarId,
              entryRefId: props.deleteEntryTarget.refId,
            },
          })
          props.onClearDeleteEntry()
        }}
      />
    </>
  )
}
