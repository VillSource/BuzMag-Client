// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getHolidayCalendarByRefIdQueryKey } from "@/api/generated/hooks/masterData/useGetHolidayCalendarByRefId"
import { getHolidayEntriesByYearQueryKey } from "@/api/generated/hooks/masterData/useGetHolidayEntriesByYear"
import { searchHolidayCalendarsQueryKey } from "@/api/generated/hooks/masterData/useSearchHolidayCalendars"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useSearchMock,
  useDetailMock,
  useEntriesMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
    useDetailMock: vi.fn(),
    useEntriesMock: vi.fn(),
    notifySuccessMock: vi.fn(),
    notifyErrorMock: vi.fn(),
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
vi.mock("@/lib/master-data/master-data-parsers", async (importOriginal) => {
  const actual = await importOriginal<typeof ParsersMod>()
  return {
    ...actual,
    notifyMasterDataSuccess: notifySuccessMock,
    notifyMasterDataError: notifyErrorMock,
  }
})
vi.mock("@/api/generated/hooks/masterData/useSearchHolidayCalendars", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchHolidayCalendars: useSearchMock }
})
vi.mock("@/api/generated/hooks/masterData/useGetHolidayCalendarByRefId", async (importOriginal) => {
  const actual = await importOriginal<typeof DetailMod>()
  return { ...actual, useGetHolidayCalendarByRefId: useDetailMock }
})
vi.mock("@/api/generated/hooks/masterData/useGetHolidayEntriesByYear", async (importOriginal) => {
  const actual = await importOriginal<typeof EntriesMod>()
  return { ...actual, useGetHolidayEntriesByYear: useEntriesMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreateHolidayCalendar", () =>
  mockMut("CreateHolidayCalendar")
)
vi.mock("@/api/generated/hooks/masterData/useUpdateHolidayCalendar", () =>
  mockMut("UpdateHolidayCalendar")
)
vi.mock("@/api/generated/hooks/masterData/useDeleteHolidayCalendar", () =>
  mockMut("DeleteHolidayCalendar")
)
vi.mock("@/api/generated/hooks/masterData/useActivateHolidayCalendar", () =>
  mockMut("ActivateHolidayCalendar")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivateHolidayCalendar", () =>
  mockMut("DeactivateHolidayCalendar")
)
vi.mock("@/api/generated/hooks/masterData/useUpsertHolidayEntry", () =>
  mockMut("UpsertHolidayEntry")
)
vi.mock("@/api/generated/hooks/masterData/useRemoveHolidayEntry", () =>
  mockMut("RemoveHolidayEntry")
)
vi.mock("@/api/generated/hooks/masterData/useCloneHolidayCalendarYear", () =>
  mockMut("CloneHolidayCalendarYear")
)

import type * as DetailMod from "@/api/generated/hooks/masterData/useGetHolidayCalendarByRefId"
import type * as EntriesMod from "@/api/generated/hooks/masterData/useGetHolidayEntriesByYear"
import type * as SearchMod from "@/api/generated/hooks/masterData/useSearchHolidayCalendars"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  useHolidayCalendarDetail,
  useHolidayCalendarMutations,
  useHolidayCalendarsList,
  useHolidayEntriesByYear,
} from "@/hooks/use-master-data-holiday-calendars"

describe("use-master-data-holiday-calendars", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useDetailMock.mockReset().mockReturnValue({ data: undefined })
    useEntriesMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries holiday calendars and disables detail/entries when refId is null", () => {
    renderHook(() =>
      useHolidayCalendarsList({ pageNumber: 1, keyword: " us ", isSystemTemplate: true })
    )
    renderHook(() => useHolidayCalendarDetail(null))
    renderHook(() => useHolidayEntriesByYear(null, 2026))

    expect(useSearchMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: "us",
          CountryCode: undefined,
          IsActive: undefined,
          IsSystemTemplate: true,
        },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(useDetailMock).toHaveBeenCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false, staleTime: 60_000 } }
    )
    expect(useEntriesMock).toHaveBeenCalledWith(
      { path: { refId: "", year: 2026 } },
      { query: { enabled: false, staleTime: 30_000 } }
    )
  })

  it("invalidates list, detail, entries, and reports clone summary counts", () => {
    const qc = createTestQueryClient()
    const detailKey = getHolidayCalendarByRefIdQueryKey({ path: { refId: "cal-1" } })
    const entriesKey = getHolidayEntriesByYearQueryKey({ path: { refId: "cal-1", year: 2027 } })
    const nestedKey = [{ url: "/api/v1/master-data/holiday-calendars/cal-1/entries" }]
    qc.setQueryData(searchHolidayCalendarsQueryKey(), {})
    qc.setQueryData(detailKey, {})
    qc.setQueryData(entriesKey, [])
    qc.setQueryData(nestedKey, [])

    renderHook(() => useHolidayCalendarMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CloneHolidayCalendarYear.onSuccess?.(
        { copiedCount: 10, skippedCount: 2, overwrittenCount: 1 },
        { body: { targetHolidayCalendarRefId: "cal-1", targetYear: 2027 } }
      )
      callbacks.CloneHolidayCalendarYear.onError?.(new Error("Year locked"))
    })

    expect(qc.getQueryState(searchHolidayCalendarsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(entriesKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(nestedKey)?.isInvalidated).toBe(true)
    expect(notifySuccessMock).toHaveBeenCalledWith(
      "Holiday year cloned",
      "Copied 10, skipped 2, overwritten 1."
    )
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Clone failed",
      expect.any(Error),
      "Failed to clone year."
    )
  })
})
