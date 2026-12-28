// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  useLookupLegalEntitiesMock,
  useLookupOrgUnitsMock,
  useGetPositionLookupsMock,
  useEnumCostCenterFunctionTypesMock,
  useGetDocumentTypesMock,
  emptyHook,
} = vi.hoisted(() => ({
  useLookupLegalEntitiesMock: vi.fn(),
  useLookupOrgUnitsMock: vi.fn(),
  useGetPositionLookupsMock: vi.fn(),
  useEnumCostCenterFunctionTypesMock: vi.fn(),
  useGetDocumentTypesMock: vi.fn(),
  emptyHook: () => ({ data: { items: [] } }),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/api/generated/hooks/organizations/useLookupLegalEntities", () => ({
  useLookupLegalEntities: useLookupLegalEntitiesMock,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupOrgUnitTypes", () => ({
  useLookupOrgUnitTypes: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupOrgUnits", () => ({
  useLookupOrgUnits: useLookupOrgUnitsMock,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupCostCenters", () => ({
  useLookupCostCenters: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupJobFamilies", () => ({
  useLookupJobFamilies: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupJobGrades", () => ({
  useLookupJobGrades: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupJobs", () => ({
  useLookupJobs: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useLookupPositions", () => ({
  useLookupPositions: emptyHook,
}))
vi.mock("@/api/generated/hooks/organizations/useGetPositionLookups", () => ({
  useGetPositionLookups: useGetPositionLookupsMock,
}))
vi.mock("@/api/generated/hooks/masterData/useEnumCostCenterFunctionTypes", () => ({
  useEnumCostCenterFunctionTypes: useEnumCostCenterFunctionTypesMock,
}))
vi.mock("@/api/generated/hooks/organizations/useGetJobLevelCategories", () => ({
  useGetJobLevelCategories: () => ({ data: [] }),
}))
vi.mock("@/api/generated/hooks/masterData/useGetDocumentTypes", () => ({
  useGetDocumentTypes: useGetDocumentTypesMock,
}))
vi.mock("@/api/generated/hooks/organizations/useGetDelegationTypes", () => ({
  useGetDelegationTypes: () => ({ data: [] }),
}))

import {
  useOrgCostCenterFunctionTypes,
  useOrgDocumentTypes,
  useOrgLegalEntityOptions,
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"

describe("use-org-lookups", () => {
  beforeEach(() => {
    useLookupLegalEntitiesMock
      .mockReset()
      .mockReturnValue({ data: { items: [{ value: "le1", label: "LE1" }] } })
    useLookupOrgUnitsMock.mockReset().mockReturnValue({ data: { items: [] } })
    useGetPositionLookupsMock.mockReset().mockReturnValue({
      data: [{ refId: "p1", code: "CEO", title: "Chief Executive", intlTitle: "Executive" }],
    })
    useEnumCostCenterFunctionTypesMock.mockReset().mockReturnValue({
      data: [
        {
          value: "OPEX",
          label: "Operating",
          description: "",
          metadata: {
            financialStatementLine: "SGA",
            isDirectOperatingCost: true,
            requiresPeriodEndAllocation: false,
          },
        },
      ],
    })
    useGetDocumentTypesMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps legal entity, org unit, position lookup, cost center function types, and document type filters", () => {
    const le = renderHook(() => useOrgLegalEntityOptions())
    expect(le.result.current.options).toHaveLength(1)

    renderHook(() => useOrgUnitOptions("all", false))
    expect(useLookupOrgUnitsMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 100, LegalEntityRefId: undefined, IsActive: true } },
      { query: { enabled: false, staleTime: 30_000 } }
    )

    const pos = renderHook(() => useOrgPositionLookupOptions("le-1"))
    expect(pos.result.current.options).toEqual([
      {
        value: "p1",
        label: "CEO — Chief Executive",
        description: "Executive",
        disable: false,
        metadata: {},
      },
    ])

    const fn = renderHook(() => useOrgCostCenterFunctionTypes())
    expect(fn.result.current.items[0]).toEqual({
      key: "OPEX",
      displayName: "Operating",
      financialStatementLine: "",
      isDirectOperatingCost: true,
      requiresPeriodEndAllocation: false,
    })

    renderHook(() => useOrgDocumentTypes({ keyword: " inv ", module: "all" }))
    expect(useGetDocumentTypesMock).toHaveBeenCalledWith(
      { query: { keyword: "inv", moduleName: undefined } },
      { query: { enabled: true, staleTime: 300_000 } }
    )
  })
})
