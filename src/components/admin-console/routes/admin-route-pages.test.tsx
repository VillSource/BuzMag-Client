// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AdminCurrenciesRoute,
  AdminFinanceRoute,
  AdminGeographyRoute,
  AdminGroupsRoute,
  AdminHolidayCalendarsRoute,
  AdminRolesRoute,
  AdminSequencesRoute,
  AdminSessionsRoute,
  AdminTimeZonesRoute,
  AdminUomRoute,
  AdminUsersRoute,
} from "./admin-route-pages"

vi.mock("@/components/admin-console/identity/users-workspace", () => ({
  UsersWorkspace: () => <div data-testid="users-workspace" />,
}))
vi.mock("@/components/admin-console/identity/roles-workspace", () => ({
  RolesWorkspace: () => <div data-testid="roles-workspace" />,
}))
vi.mock("@/components/admin-console/identity/groups-workspace", () => ({
  GroupsWorkspace: () => <div data-testid="groups-workspace" />,
}))
vi.mock("@/components/admin-console/identity/sessions-workspace", () => ({
  SessionsWorkspace: () => <div data-testid="sessions-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/geography/geography-workspace", () => ({
  GeographyWorkspace: () => <div data-testid="geography-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/currencies/currencies-workspace", () => ({
  CurrenciesWorkspace: () => <div data-testid="currencies-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/finance/finance-workspace", () => ({
  FinanceWorkspace: () => <div data-testid="finance-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/uom/uom-workspace", () => ({
  UomWorkspace: () => <div data-testid="uom-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/sequences/sequences-workspace", () => ({
  SequencesWorkspace: () => <div data-testid="sequences-workspace" />,
}))
vi.mock("@/components/admin-console/master-data/time-zones/time-zones-workspace", () => ({
  TimeZonesWorkspace: () => <div data-testid="time-zones-workspace" />,
}))
vi.mock(
  "@/components/admin-console/master-data/holiday-calendars/holiday-calendars-workspace",
  () => ({
    HolidayCalendarsWorkspace: () => <div data-testid="holiday-calendars-workspace" />,
  })
)

afterEach(() => {
  cleanup()
})

describe("admin-route-pages", () => {
  it.each([
    ["AdminUsersRoute", AdminUsersRoute, "users-workspace"],
    ["AdminRolesRoute", AdminRolesRoute, "roles-workspace"],
    ["AdminGroupsRoute", AdminGroupsRoute, "groups-workspace"],
    ["AdminSessionsRoute", AdminSessionsRoute, "sessions-workspace"],
    ["AdminGeographyRoute", AdminGeographyRoute, "geography-workspace"],
    ["AdminCurrenciesRoute", AdminCurrenciesRoute, "currencies-workspace"],
    ["AdminFinanceRoute", AdminFinanceRoute, "finance-workspace"],
    ["AdminUomRoute", AdminUomRoute, "uom-workspace"],
    ["AdminSequencesRoute", AdminSequencesRoute, "sequences-workspace"],
    ["AdminTimeZonesRoute", AdminTimeZonesRoute, "time-zones-workspace"],
    ["AdminHolidayCalendarsRoute", AdminHolidayCalendarsRoute, "holiday-calendars-workspace"],
  ])("%s renders its mapped workspace", (_name, Component, testId) => {
    render(<Component />)
    expect(screen.getByTestId(testId)).toBeInTheDocument()
  })
})
