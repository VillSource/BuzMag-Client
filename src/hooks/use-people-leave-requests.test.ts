// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getLeaveRequestByRefIdQueryKey } from "@/api/generated/hooks/leave/useGetLeaveRequestByRefId"
import { searchLeaveRequestsQueryKey } from "@/api/generated/hooks/leave/useSearchLeaveRequests"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useListMock, useDetailMock, toastAddMock, previewMutateAsync, callbacks, mockMut } =
  vi.hoisted(() => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useListMock: vi.fn(),
      useDetailMock: vi.fn(),
      toastAddMock: vi.fn(),
      previewMutateAsync: vi.fn(),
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
vi.mock("@/api/generated/hooks/leave/useSearchLeaveRequests", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchLeaveRequests: useListMock }
})
vi.mock("@/api/generated/hooks/leave/useGetLeaveRequestByRefId", async (importOriginal) => {
  const actual = await importOriginal<typeof DetailMod>()
  return { ...actual, useGetLeaveRequestByRefId: useDetailMock }
})
vi.mock("@/api/generated/hooks/leave/usePreviewLeaveRequest", () => ({
  usePreviewLeaveRequest: () => ({ mutateAsync: previewMutateAsync }),
}))
vi.mock("@/api/generated/hooks/leave/useCreateLeaveRequestDraft", () =>
  mockMut("CreateLeaveRequestDraft")
)
vi.mock("@/api/generated/hooks/leave/useUpdateLeaveRequestDraft", () =>
  mockMut("UpdateLeaveRequestDraft")
)
vi.mock("@/api/generated/hooks/leave/useSubmitLeaveRequest", () => mockMut("SubmitLeaveRequest"))
vi.mock("@/api/generated/hooks/leave/useApproveLeaveRequest", () => mockMut("ApproveLeaveRequest"))
vi.mock("@/api/generated/hooks/leave/useRejectLeaveRequest", () => mockMut("RejectLeaveRequest"))
vi.mock("@/api/generated/hooks/leave/useReturnLeaveRequest", () => mockMut("ReturnLeaveRequest"))
vi.mock("@/api/generated/hooks/leave/useCancelLeaveRequest", () => mockMut("CancelLeaveRequest"))

import type * as DetailMod from "@/api/generated/hooks/leave/useGetLeaveRequestByRefId"
import type * as SearchMod from "@/api/generated/hooks/leave/useSearchLeaveRequests"
import {
  useLeaveRequestDetailQuery,
  useLeaveRequestMutations,
  useLeaveRequestsListQuery,
} from "@/hooks/use-people-leave-requests"

describe("use-people-leave-requests", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    previewMutateAsync.mockReset()
    useListMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useDetailMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries leave requests with normalized filters and disables detail when refId is null", () => {
    renderHook(() =>
      useLeaveRequestsListQuery({
        pageNumber: 1,
        employeeId: "",
        leaveTypeId: "lt1",
        status: "Pending",
      })
    )
    renderHook(() => useLeaveRequestDetailQuery(null))

    expect(useListMock).toHaveBeenCalledWith(
      {
        query: {
          EmployeeRefId: undefined,
          LeaveTypeRefId: "lt1",
          Status: "Pending",
          PolicyYear: undefined,
          FromDate: undefined,
          ToDate: undefined,
          PageNumber: 1,
          PageSize: 20,
        },
      },
      { query: { staleTime: 20_000 } }
    )
    expect(useDetailMock).toHaveBeenCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false, staleTime: 15_000 } }
    )
  })

  it("invalidates requests and balances and distinguishes applied vs non-applied outcomes", async () => {
    const qc = createTestQueryClient()
    const detailKey = getLeaveRequestByRefIdQueryKey({ path: { refId: "lr-1" } })
    const balKey = [{ url: "/api/v1/leave/balances" }]
    qc.setQueryData(searchLeaveRequestsQueryKey(), {})
    qc.setQueryData(detailKey, {})
    qc.setQueryData(balKey, [])

    const { result } = renderHook(() => useLeaveRequestMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      callbacks.ApproveLeaveRequest.onSuccess?.(
        { applied: true, status: "Approved" },
        { path: { refId: "lr-1" } }
      )
      callbacks.RejectLeaveRequest.onSuccess?.(
        { applied: false, status: "Cancelled", message: "" },
        { path: { refId: "lr-1" } }
      )
      callbacks.CancelLeaveRequest.onError?.(new Error("Already approved"))
    })

    await act(async () => {
      await result.current.preview({ employeeRefId: "e1" } as never)
    })

    expect(previewMutateAsync).toHaveBeenCalledWith({ body: { employeeRefId: "e1" } })
    expect(qc.getQueryState(searchLeaveRequestsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(balKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Leave request approved" })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "info",
      title: "Action not applied",
      description: "Current status is Cancelled.",
    })
  })
})
