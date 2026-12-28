// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useAssignsMock,
  useResolvedMock,
  useCalMock,
  useRangeMock,
  getRangeClientMock,
  toastAddMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useAssignsMock: vi.fn(),
    useResolvedMock: vi.fn(),
    useCalMock: vi.fn(),
    useRangeMock: vi.fn(),
    getRangeClientMock: vi.fn(),
    toastAddMock: vi.fn(),
    callbacks: cbs,
    mockMut: (key: string) => ({
      [`use${key}`]: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
        cbs[key] = o.mutation
        return { mutateAsync: vi.fn(), isPending: false }
      },
    }),
  }
})

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/clients/timeAttendance/getEmployeeRosterRange", () => ({
  getEmployeeRosterRange: (args: unknown) => ({ unwrap: () => getRangeClientMock(args) }),
}))
vi.mock("@/api/generated/hooks/timeAttendance/useGetEmployeeScheduleAssignments", () => ({
  useGetEmployeeScheduleAssignments: useAssignsMock,
}))
vi.mock("@/api/generated/hooks/timeAttendance/useResolveEmployeeSchedule", () => ({
  useResolveEmployeeSchedule: useResolvedMock,
}))
vi.mock("@/api/generated/hooks/timeAttendance/useGetEmployeeHolidayCalendarRefId", () => ({
  useGetEmployeeHolidayCalendarRefId: useCalMock,
}))
vi.mock("@/api/generated/hooks/timeAttendance/useGetEmployeeRosterRange", () => ({
  useGetEmployeeRosterRange: useRangeMock,
}))
vi.mock("@/api/generated/hooks/timeAttendance/useAssignEmployeeSchedule", () =>
  mockMut("AssignEmployeeSchedule")
)
vi.mock("@/api/generated/hooks/timeAttendance/useUpdateEmployeeScheduleAssignment", () =>
  mockMut("UpdateEmployeeScheduleAssignment")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeleteEmployeeScheduleAssignment", () =>
  mockMut("DeleteEmployeeScheduleAssignment")
)
vi.mock("@/api/generated/hooks/timeAttendance/useUpsertShiftRosterEntry", () =>
  mockMut("UpsertShiftRosterEntry")
)
vi.mock("@/api/generated/hooks/timeAttendance/usePublishShiftRosterEntry", () =>
  mockMut("PublishShiftRosterEntry")
)
vi.mock("@/api/generated/hooks/timeAttendance/useBulkPublishRosterEntries", () =>
  mockMut("BulkPublishRosterEntries")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeleteShiftRosterEntry", () =>
  mockMut("DeleteShiftRosterEntry")
)

import {
  useEmployeeHolidayCalendarIdQuery,
  useEmployeeResolvedScheduleQuery,
  useEmployeeRosterRangeQuery,
  useEmployeeScheduleAssignmentsQuery,
  useRosterMutations,
  useTeamWeeklyRosterQueries,
} from "@/hooks/use-people-roster"

describe("use-people-roster", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    getRangeClientMock.mockReset()
    useAssignsMock.mockReset().mockReturnValue({ data: [] })
    useResolvedMock.mockReset().mockReturnValue({ data: undefined })
    useCalMock.mockReset().mockReturnValue({ data: undefined })
    useRangeMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("disables single-employee roster queries on null id and aggregates weekly roster map", async () => {
    renderHook(() => useEmployeeScheduleAssignmentsQuery(null))
    renderHook(() =>
      useEmployeeResolvedScheduleQuery({
        employeeId: null,
        fromDate: "2026-01-01",
        toDate: "2026-01-07",
      })
    )
    renderHook(() => useEmployeeHolidayCalendarIdQuery(null))
    renderHook(() =>
      useEmployeeRosterRangeQuery({
        employeeId: null,
        fromDate: "2026-01-01",
        toDate: "2026-01-07",
      })
    )

    expect(useAssignsMock).toHaveBeenCalledWith(
      { path: { employeeRefId: "" }, query: {} },
      { query: { enabled: false, staleTime: 30_000 } }
    )

    getRangeClientMock.mockResolvedValue([{ refId: "r1" }])
    const { result } = renderHook(
      () =>
        useTeamWeeklyRosterQueries({
          employeeIds: ["e1"],
          fromDate: "2026-01-01",
          toDate: "2026-01-07",
        }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => {
      expect(result.current.rosterByEmployee.get("e1")).toHaveLength(1)
    })
  })

  it("invalidates only /time-attendance/ caches and formats bulk publish toast", () => {
    const qc = createTestQueryClient()
    const taKey = [{ url: "/api/v1/time-attendance/roster/employee/e1" }]
    const otherKey = [{ url: "/api/v1/leave/types" }]
    qc.setQueryData(taKey, [])
    qc.setQueryData(otherKey, [])

    renderHook(() => useRosterMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.BulkPublishRosterEntries.onSuccess?.(4)
      callbacks.PublishShiftRosterEntry.onError?.(new Error("Missing shift"))
    })

    expect(qc.getQueryState(taKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(otherKey)?.isInvalidated).toBe(false)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Roster published",
      description: "Published 4 draft entries.",
    })
  })
})
