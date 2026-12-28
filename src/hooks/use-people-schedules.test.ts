// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorkScheduleTemplateByRefIdQueryKey } from "@/api/generated/hooks/timeAttendance/useGetWorkScheduleTemplateByRefId"
import { searchWorkScheduleTemplatesQueryKey } from "@/api/generated/hooks/timeAttendance/useSearchWorkScheduleTemplates"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useDetailMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
    useDetailMock: vi.fn(),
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
vi.mock(
  "@/api/generated/hooks/timeAttendance/useSearchWorkScheduleTemplates",
  async (importOriginal) => {
    const actual = await importOriginal<typeof SearchMod>()
    return { ...actual, useSearchWorkScheduleTemplates: useSearchMock }
  }
)
vi.mock(
  "@/api/generated/hooks/timeAttendance/useGetWorkScheduleTemplateByRefId",
  async (importOriginal) => {
    const actual = await importOriginal<typeof DetailMod>()
    return { ...actual, useGetWorkScheduleTemplateByRefId: useDetailMock }
  }
)
vi.mock("@/api/generated/hooks/timeAttendance/useCreateWorkScheduleTemplate", () =>
  mockMut("CreateWorkScheduleTemplate")
)
vi.mock("@/api/generated/hooks/timeAttendance/useUpdateWorkScheduleTemplate", () =>
  mockMut("UpdateWorkScheduleTemplate")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeleteWorkScheduleTemplate", () =>
  mockMut("DeleteWorkScheduleTemplate")
)
vi.mock("@/api/generated/hooks/timeAttendance/useActivateWorkScheduleTemplate", () =>
  mockMut("ActivateWorkScheduleTemplate")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeactivateWorkScheduleTemplate", () =>
  mockMut("DeactivateWorkScheduleTemplate")
)
vi.mock("@/api/generated/hooks/timeAttendance/useReplaceSchedulePatternDays", () =>
  mockMut("ReplaceSchedulePatternDays")
)

import type * as DetailMod from "@/api/generated/hooks/timeAttendance/useGetWorkScheduleTemplateByRefId"
import type * as SearchMod from "@/api/generated/hooks/timeAttendance/useSearchWorkScheduleTemplates"
import {
  useWorkScheduleTemplateDetailQuery,
  useWorkScheduleTemplateMutations,
  useWorkScheduleTemplatesQuery,
} from "@/hooks/use-people-schedules"

describe("use-people-schedules", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useDetailMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries schedule templates with defaults and disables detail for null refId", () => {
    renderHook(() => useWorkScheduleTemplatesQuery({ keyword: " 5x8 ", scheduleMode: "Fixed" }))
    renderHook(() => useWorkScheduleTemplateDetailQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 50,
          Keyword: "5x8",
          ScheduleMode: "Fixed",
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(useDetailMock).toHaveBeenCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false, staleTime: 30_000 } }
    )
  })

  it("invalidates schedule list and detail caches on mutations", () => {
    const qc = createTestQueryClient()
    const detailKey = getWorkScheduleTemplateByRefIdQueryKey({ path: { refId: "st1" } })
    qc.setQueryData(searchWorkScheduleTemplatesQueryKey(), {})
    qc.setQueryData(detailKey, {})

    renderHook(() => useWorkScheduleTemplateMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ReplaceSchedulePatternDays.onSuccess?.({}, { path: { refId: "st1" } })
      callbacks.CreateWorkScheduleTemplate.onError?.(new Error("Invalid hours"))
    })

    expect(qc.getQueryState(searchWorkScheduleTemplatesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Schedule pattern days saved",
    })
  })
})
