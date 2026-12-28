// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getOrganizationUnitTypeQueryKey } from "@/api/generated/hooks/organizations/useGetOrganizationUnitType"
import { searchOrganizationUnitTypesQueryKey } from "@/api/generated/hooks/organizations/useSearchOrganizationUnitTypes"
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
vi.mock(
  "@/api/generated/hooks/organizations/useSearchOrganizationUnitTypes",
  async (importOriginal) => {
    const actual = await importOriginal<typeof SearchMod>()
    return { ...actual, useSearchOrganizationUnitTypes: useSearchMock }
  }
)
vi.mock(
  "@/api/generated/hooks/organizations/useGetOrganizationUnitType",
  async (importOriginal) => {
    const actual = await importOriginal<typeof GetMod>()
    return { ...actual, useGetOrganizationUnitType: useGetMock }
  }
)
vi.mock("@/api/generated/hooks/organizations/useCreateOrganizationUnitType", () =>
  mockMut("CreateOrganizationUnitType")
)
vi.mock("@/api/generated/hooks/organizations/useUpdateOrganizationUnitType", () =>
  mockMut("UpdateOrganizationUnitType")
)
vi.mock("@/api/generated/hooks/organizations/useActivateOrganizationUnitType", () =>
  mockMut("ActivateOrganizationUnitType")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivateOrganizationUnitType", () =>
  mockMut("DeactivateOrganizationUnitType")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteOrganizationUnitType", () =>
  mockMut("DeleteOrganizationUnitType")
)

import type * as GetMod from "@/api/generated/hooks/organizations/useGetOrganizationUnitType"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchOrganizationUnitTypes"
import {
  useOrgUnitTypeDetailQuery,
  useOrgUnitTypeMutations,
  useOrgUnitTypesQuery,
} from "@/hooks/use-org-unit-types"

describe("use-org-unit-types", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries unit types and disables detail query when refId is null", () => {
    renderHook(() =>
      useOrgUnitTypesQuery({
        pageNumber: 1,
        pageSize: 10,
        keyword: " dept ",
        statusFilter: "inactive",
      })
    )
    renderHook(() => useOrgUnitTypeDetailQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: { PageNumber: 1, PageSize: 10, Keyword: "dept", IsActive: false },
    })
    expect(useGetMock).toHaveBeenCalledWith({ path: { refId: "" } }, { query: { enabled: false } })
  })

  it("invalidates unit type caches on mutations and toasts errors", () => {
    const qc = createTestQueryClient()
    const detail = getOrganizationUnitTypeQueryKey({ path: { refId: "ut1" } })
    qc.setQueryData(searchOrganizationUnitTypesQueryKey(), {})
    qc.setQueryData(detail, {})

    renderHook(() => useOrgUnitTypeMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateOrganizationUnitType.onSuccess?.()
      callbacks.UpdateOrganizationUnitType.onSuccess?.({}, { path: { refId: "ut1" } })
      callbacks.DeleteOrganizationUnitType.onError?.(new Error("In use"))
    })

    expect(qc.getQueryState(searchOrganizationUnitTypesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Delete failed" })
    )
  })
})
