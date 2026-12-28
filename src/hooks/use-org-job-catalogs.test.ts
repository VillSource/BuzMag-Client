// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getJobFamilyQueryKey } from "@/api/generated/hooks/organizations/useGetJobFamily"
import { getJobGradeQueryKey } from "@/api/generated/hooks/organizations/useGetJobGrade"
import { searchJobFamiliesQueryKey } from "@/api/generated/hooks/organizations/useSearchJobFamilies"
import { searchJobGradesQueryKey } from "@/api/generated/hooks/organizations/useSearchJobGrades"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useFamiliesMock,
  useFamilyMock,
  useGradesMock,
  useGradeMock,
  toastAddMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useFamiliesMock: vi.fn(),
    useFamilyMock: vi.fn(),
    useGradesMock: vi.fn(),
    useGradeMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/organizations/useSearchJobFamilies", async (importOriginal) => {
  const actual = await importOriginal<typeof FamiliesMod>()
  return { ...actual, useSearchJobFamilies: useFamiliesMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetJobFamily", async (importOriginal) => {
  const actual = await importOriginal<typeof FamilyMod>()
  return { ...actual, useGetJobFamily: useFamilyMock }
})
vi.mock("@/api/generated/hooks/organizations/useSearchJobGrades", async (importOriginal) => {
  const actual = await importOriginal<typeof GradesMod>()
  return { ...actual, useSearchJobGrades: useGradesMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetJobGrade", async (importOriginal) => {
  const actual = await importOriginal<typeof GradeMod>()
  return { ...actual, useGetJobGrade: useGradeMock }
})
vi.mock("@/api/generated/hooks/organizations/useCreateJobFamily", () => mockMut("CreateJobFamily"))
vi.mock("@/api/generated/hooks/organizations/useUpdateJobFamily", () => mockMut("UpdateJobFamily"))
vi.mock("@/api/generated/hooks/organizations/useActivateJobFamily", () =>
  mockMut("ActivateJobFamily")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivateJobFamily", () =>
  mockMut("DeactivateJobFamily")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteJobFamily", () => mockMut("DeleteJobFamily"))
vi.mock("@/api/generated/hooks/organizations/useCreateJobGrade", () => mockMut("CreateJobGrade"))
vi.mock("@/api/generated/hooks/organizations/useUpdateJobGrade", () => mockMut("UpdateJobGrade"))
vi.mock("@/api/generated/hooks/organizations/useActivateJobGrade", () =>
  mockMut("ActivateJobGrade")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivateJobGrade", () =>
  mockMut("DeactivateJobGrade")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteJobGrade", () => mockMut("DeleteJobGrade"))

import type * as FamilyMod from "@/api/generated/hooks/organizations/useGetJobFamily"
import type * as GradeMod from "@/api/generated/hooks/organizations/useGetJobGrade"
import type * as FamiliesMod from "@/api/generated/hooks/organizations/useSearchJobFamilies"
import type * as GradesMod from "@/api/generated/hooks/organizations/useSearchJobGrades"
import {
  useOrgJobFamiliesQuery,
  useOrgJobFamilyDetailQuery,
  useOrgJobFamilyMutations,
  useOrgJobGradeDetailQuery,
  useOrgJobGradeMutations,
  useOrgJobGradesQuery,
} from "@/hooks/use-org-job-catalogs"

describe("use-org-job-catalogs", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useFamiliesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGradesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useFamilyMock.mockReset().mockReturnValue({ data: undefined })
    useGradeMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries job families/grades and disables detail queries when refId is null", () => {
    renderHook(() =>
      useOrgJobFamiliesQuery({
        pageNumber: 1,
        pageSize: 10,
        keyword: " eng ",
        statusFilter: "active",
      })
    )
    renderHook(() =>
      useOrgJobGradesQuery({ pageNumber: 1, pageSize: 10, keyword: "", statusFilter: "inactive" })
    )
    renderHook(() => useOrgJobFamilyDetailQuery(null))
    renderHook(() => useOrgJobGradeDetailQuery(null))

    expect(useFamiliesMock).toHaveBeenCalledWith({
      query: { PageNumber: 1, PageSize: 10, Keyword: "eng", IsActive: true },
    })
    expect(useGradesMock).toHaveBeenCalledWith({
      query: { PageNumber: 1, PageSize: 10, Keyword: undefined, IsActive: false },
    })
    expect(useFamilyMock).toHaveBeenCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false } }
    )
    expect(useGradeMock).toHaveBeenCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false } }
    )
  })

  it("invalidates family and grade caches on mutations", () => {
    const qc = createTestQueryClient()
    const famDetail = getJobFamilyQueryKey({ path: { refId: "f1" } })
    const grdDetail = getJobGradeQueryKey({ path: { refId: "g1" } })
    qc.setQueryData(searchJobFamiliesQueryKey(), {})
    qc.setQueryData(searchJobGradesQueryKey(), {})
    qc.setQueryData(famDetail, {})
    qc.setQueryData(grdDetail, {})

    renderHook(() => useOrgJobFamilyMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => useOrgJobGradeMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.UpdateJobFamily.onSuccess?.({}, { path: { refId: "f1" } })
      callbacks.DeleteJobGrade.onSuccess?.({}, { path: { refId: "g1" } })
      callbacks.CreateJobGrade.onError?.(new Error("Dup"))
    })

    expect(qc.getQueryState(searchJobFamiliesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchJobGradesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(famDetail)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(grdDetail)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Create failed" })
    )
  })
})
