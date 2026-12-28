// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getJobQueryKey } from "@/api/generated/hooks/organizations/useGetJob"
import { searchJobsQueryKey } from "@/api/generated/hooks/organizations/useSearchJobs"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useGetMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
    useGetMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/organizations/useSearchJobs", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchJobs: useSearchMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetJob", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetJob: useGetMock }
})
vi.mock("@/api/generated/hooks/organizations/useCreateJob", () => mockMut("CreateJob"))
vi.mock("@/api/generated/hooks/organizations/useUpdateJob", () => mockMut("UpdateJob"))
vi.mock("@/api/generated/hooks/organizations/useActivateJob", () => mockMut("ActivateJob"))
vi.mock("@/api/generated/hooks/organizations/useDeactivateJob", () => mockMut("DeactivateJob"))
vi.mock("@/api/generated/hooks/organizations/useDeleteJob", () => mockMut("DeleteJob"))

import type * as GetMod from "@/api/generated/hooks/organizations/useGetJob"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchJobs"
import { useOrgJobDetailQuery, useOrgJobMutations, useOrgJobsQuery } from "@/hooks/use-org-jobs"

describe("use-org-jobs", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps job filters and disables detail query when refId is null", () => {
    renderHook(() =>
      useOrgJobsQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: " dev ",
        familyRefId: "fam-1",
        jobGradeRefId: "all",
        statusFilter: "all",
      })
    )
    renderHook(() => useOrgJobDetailQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 20,
        Keyword: "dev",
        FamilyRefId: "fam-1",
        JobGradeRefId: undefined,
        IsActive: undefined,
      },
    })
    expect(useGetMock).toHaveBeenCalledWith({ path: { refId: "" } }, { query: { enabled: false } })
  })

  it("invalidates job queries on mutations and reports errors", () => {
    const qc = createTestQueryClient()
    const detail = getJobQueryKey({ path: { refId: "j1" } })
    qc.setQueryData(searchJobsQueryKey(), {})
    qc.setQueryData(detail, {})

    renderHook(() => useOrgJobMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ActivateJob.onSuccess?.({}, { path: { refId: "j1" } })
      callbacks.DeleteJob.onError?.(new Error("Referenced"))
    })

    expect(qc.getQueryState(searchJobsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Job activated" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Delete failed" })
    )
  })
})
