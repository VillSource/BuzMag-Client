// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { usePersonMock, useWorkerMock, useLegalEntityMock, useEnumMock } = vi.hoisted(() => ({
  usePersonMock: vi.fn(),
  useWorkerMock: vi.fn(),
  useLegalEntityMock: vi.fn(),
  useEnumMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/api/generated/hooks/people/useGetPeoplePersonLookupOptions", () => ({
  useGetPeoplePersonLookupOptions: usePersonMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleWorkerLookupOptions", () => ({
  useGetPeopleWorkerLookupOptions: useWorkerMock,
}))
vi.mock("@/api/generated/hooks/organizations/useGetLegalEntity", () => ({
  useGetLegalEntity: useLegalEntityMock,
}))
vi.mock("@/api/generated/hooks/masterData/useEnumGenders", () => ({ useEnumGenders: useEnumMock }))
vi.mock("@/api/generated/hooks/masterData/useEnumIdentificationTypes", () => ({
  useEnumIdentificationTypes: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleWorkerTypeEnumOptions", () => ({
  useGetPeopleWorkerTypeEnumOptions: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleEngagementCategoryEnumOptions", () => ({
  useGetPeopleEngagementCategoryEnumOptions: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleWorkRelationshipStatusEnumOptions", () => ({
  useGetPeopleWorkRelationshipStatusEnumOptions: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeoplePositionAssignmentTypeEnumOptions", () => ({
  useGetPeoplePositionAssignmentTypeEnumOptions: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleTerminationCategoryEnumOptions", () => ({
  useGetPeopleTerminationCategoryEnumOptions: useEnumMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPeopleWorkforceActionTypeEnumOptions", () => ({
  useGetPeopleWorkforceActionTypeEnumOptions: useEnumMock,
}))

import {
  usePeopleGenderOptions,
  usePeoplePersonOptions,
  usePeopleTaxBranchOptions,
  usePeopleWorkerOptions,
} from "@/hooks/use-people-lookups"

describe("use-people-lookups", () => {
  beforeEach(() => {
    usePersonMock.mockReset().mockReturnValue({ data: [{ value: "p1", label: "Ada" }] })
    useWorkerMock.mockReset().mockReturnValue({ data: [{ value: "w1", label: "Ada W" }] })
    useLegalEntityMock.mockReset().mockReturnValue({
      data: {
        branches: [
          { refId: "b1", branchCode: "HQ", name: "Main", intlName: "Main Intl", isActive: true },
          { refId: "b2", branchCode: "OLD", name: "Closed", isActive: false },
        ],
      },
    })
    useEnumMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps person, worker, active tax branch options, and falls back for empty enum data", () => {
    const persons = renderHook(() => usePeoplePersonOptions(" ada "))
    expect(persons.result.current.options).toHaveLength(1)
    expect(usePersonMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 100, Keyword: "ada", IsActive: true } },
      { query: { enabled: true, staleTime: 30_000 } }
    )

    renderHook(() => usePeopleWorkerOptions({ legalEntityRefId: "all", keyword: " " }))
    expect(useWorkerMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 100,
          Keyword: undefined,
          LegalEntityRefId: undefined,
          IsActive: true,
        },
      },
      { query: { enabled: true, staleTime: 30_000 } }
    )

    const branches = renderHook(() => usePeopleTaxBranchOptions("le-1"))
    expect(branches.result.current.options).toEqual([
      { value: "b1", label: "HQ — Main", description: "Main Intl", disable: false, metadata: {} },
    ])

    renderHook(() => usePeopleTaxBranchOptions("all"))
    expect(useLegalEntityMock).toHaveBeenLastCalledWith(
      { path: { refId: "" } },
      { query: { enabled: false, staleTime: 60_000 } }
    )

    const genders = renderHook(() => usePeopleGenderOptions())
    expect(genders.result.current.options.length).toBeGreaterThan(0)
  })
})
