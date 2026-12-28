// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getOrganizationTreeQueryKey } from "@/api/generated/hooks/organizations/useGetOrganizationTree"
import { getOrganizationUnitQueryKey } from "@/api/generated/hooks/organizations/useGetOrganizationUnit"
import { getOrganizationUnitLeadershipChainQueryKey } from "@/api/generated/hooks/organizations/useGetOrganizationUnitLeadershipChain"
import { searchOrganizationUnitsQueryKey } from "@/api/generated/hooks/organizations/useSearchOrganizationUnits"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useTreeMock, useGetMock, useChainMock, toastAddMock, callbacks, mockMut } =
  vi.hoisted(() => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useSearchMock: vi.fn(),
      useTreeMock: vi.fn(),
      useGetMock: vi.fn(),
      useChainMock: vi.fn(),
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
  "@/api/generated/hooks/organizations/useSearchOrganizationUnits",
  async (importOriginal) => {
    const actual = await importOriginal<typeof SearchMod>()
    return { ...actual, useSearchOrganizationUnits: useSearchMock }
  }
)
vi.mock("@/api/generated/hooks/organizations/useGetOrganizationTree", async (importOriginal) => {
  const actual = await importOriginal<typeof TreeMod>()
  return { ...actual, useGetOrganizationTree: useTreeMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetOrganizationUnit", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetOrganizationUnit: useGetMock }
})
vi.mock(
  "@/api/generated/hooks/organizations/useGetOrganizationUnitLeadershipChain",
  async (importOriginal) => {
    const actual = await importOriginal<typeof ChainMod>()
    return { ...actual, useGetOrganizationUnitLeadershipChain: useChainMock }
  }
)
vi.mock("@/api/generated/hooks/organizations/useCreateOrganizationUnit", () =>
  mockMut("CreateOrganizationUnit")
)
vi.mock("@/api/generated/hooks/organizations/useUpdateOrganizationUnit", () =>
  mockMut("UpdateOrganizationUnit")
)
vi.mock("@/api/generated/hooks/organizations/useMoveOrganizationUnit", () =>
  mockMut("MoveOrganizationUnit")
)
vi.mock("@/api/generated/hooks/organizations/useAssignOrganizationUnitManagerPosition", () =>
  mockMut("AssignOrganizationUnitManagerPosition")
)
vi.mock("@/api/generated/hooks/organizations/useActivateOrganizationUnit", () =>
  mockMut("ActivateOrganizationUnit")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivateOrganizationUnit", () =>
  mockMut("DeactivateOrganizationUnit")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteOrganizationUnit", () =>
  mockMut("DeleteOrganizationUnit")
)

import type * as TreeMod from "@/api/generated/hooks/organizations/useGetOrganizationTree"
import type * as GetMod from "@/api/generated/hooks/organizations/useGetOrganizationUnit"
import type * as ChainMod from "@/api/generated/hooks/organizations/useGetOrganizationUnitLeadershipChain"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchOrganizationUnits"
import {
  useOrgTreeQuery,
  useOrgUnitDetailQuery,
  useOrgUnitLeadershipChainQuery,
  useOrgUnitMutations,
  useOrgUnitsQuery,
} from "@/hooks/use-org-units"

describe("use-org-units", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useTreeMock.mockReset().mockReturnValue({ data: [] })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
    useChainMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps org unit filters and disables tree/detail/chain queries when ids are empty", () => {
    renderHook(() =>
      useOrgUnitsQuery({
        pageNumber: 1,
        pageSize: 10,
        keyword: " eng ",
        legalEntityRefId: "le1",
        typeRefId: "all",
        statusFilter: "active",
        vacantManagerOnly: true,
      })
    )
    renderHook(() => useOrgTreeQuery("", true))
    renderHook(() => useOrgUnitDetailQuery(null))
    renderHook(() => useOrgUnitLeadershipChainQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 10,
        Keyword: "eng",
        LegalEntityRefId: "le1",
        TypeRefId: undefined,
        IsActive: true,
        VacantManagerOnly: true,
      },
    })
    expect(useTreeMock).toHaveBeenCalledWith(
      { query: { LegalEntityRefId: undefined, ActiveOnly: true } },
      { query: { enabled: false } }
    )
  })

  it("invalidates units, tree, detail, and leadership chain caches on mutations", () => {
    const qc = createTestQueryClient()
    const detail = getOrganizationUnitQueryKey({ path: { refId: "ou1" } })
    const chain = getOrganizationUnitLeadershipChainQueryKey({ path: { refId: "ou1" } })
    qc.setQueryData(searchOrganizationUnitsQueryKey(), {})
    qc.setQueryData(getOrganizationTreeQueryKey(), [])
    qc.setQueryData(detail, {})
    qc.setQueryData(chain, [])

    renderHook(() => useOrgUnitMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.MoveOrganizationUnit.onSuccess?.({}, { path: { refId: "ou1" } })
      callbacks.AssignOrganizationUnitManagerPosition.onSuccess?.({}, { path: { refId: "ou1" } })
      callbacks.ActivateOrganizationUnit.onError?.(new Error("Parent inactive"))
    })

    expect(qc.getQueryState(searchOrganizationUnitsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(getOrganizationTreeQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(chain)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Manager position updated",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Activation failed" })
    )
  })
})
