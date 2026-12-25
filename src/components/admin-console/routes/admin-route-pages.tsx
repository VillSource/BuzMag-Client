import { GroupsWorkspace } from "@/components/admin-console/identity/groups-workspace"
import { RolesWorkspace } from "@/components/admin-console/identity/roles-workspace"
import { SessionsWorkspace } from "@/components/admin-console/identity/sessions-workspace"
import { UsersWorkspace } from "@/components/admin-console/identity/users-workspace"
import { CurrenciesWorkspace } from "@/components/admin-console/master-data/currencies/currencies-workspace"
import { FinanceWorkspace } from "@/components/admin-console/master-data/finance/finance-workspace"
import { GeographyWorkspace } from "@/components/admin-console/master-data/geography/geography-workspace"
import { HolidayCalendarsWorkspace } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendars-workspace"
import { SequencesWorkspace } from "@/components/admin-console/master-data/sequences/sequences-workspace"
import { TimeZonesWorkspace } from "@/components/admin-console/master-data/time-zones/time-zones-workspace"
import { UomWorkspace } from "@/components/admin-console/master-data/uom/uom-workspace"

export function AdminUsersRoute() {
  return <UsersWorkspace />
}

export function AdminRolesRoute() {
  return <RolesWorkspace />
}

export function AdminGroupsRoute() {
  return <GroupsWorkspace />
}

export function AdminSessionsRoute() {
  return <SessionsWorkspace />
}

export function AdminGeographyRoute() {
  return <GeographyWorkspace />
}

export function AdminCurrenciesRoute() {
  return <CurrenciesWorkspace />
}

export function AdminFinanceRoute() {
  return <FinanceWorkspace />
}

export function AdminUomRoute() {
  return <UomWorkspace />
}

export function AdminSequencesRoute() {
  return <SequencesWorkspace />
}

export function AdminTimeZonesRoute() {
  return <TimeZonesWorkspace />
}

export function AdminHolidayCalendarsRoute() {
  return <HolidayCalendarsWorkspace />
}
