// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchUnitsOfMeasureQueryKey } from "@/api/generated/hooks/masterData/useSearchUnitsOfMeasure"
import { searchUomConversionsQueryKey } from "@/api/generated/hooks/masterData/useSearchUomConversions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useUomMock,
  useConvMock,
  invalidateLookupMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useUomMock: vi.fn(),
    useConvMock: vi.fn(),
    invalidateLookupMock: vi.fn(),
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
vi.mock("@/hooks/use-master-data-options", () => ({
  invalidateMasterDataLookupCache: invalidateLookupMock,
}))
vi.mock("@/lib/master-data/master-data-parsers", async (importOriginal) => {
  const actual = await importOriginal<typeof ParsersMod>()
  return {
    ...actual,
    notifyMasterDataSuccess: notifySuccessMock,
    notifyMasterDataError: notifyErrorMock,
  }
})
vi.mock("@/api/generated/hooks/masterData/useSearchUnitsOfMeasure", async (importOriginal) => {
  const actual = await importOriginal<typeof UomMod>()
  return { ...actual, useSearchUnitsOfMeasure: useUomMock }
})
vi.mock("@/api/generated/hooks/masterData/useSearchUomConversions", async (importOriginal) => {
  const actual = await importOriginal<typeof ConvMod>()
  return { ...actual, useSearchUomConversions: useConvMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreateUnitOfMeasure", () =>
  mockMut("CreateUnitOfMeasure")
)
vi.mock("@/api/generated/hooks/masterData/useUpdateUnitOfMeasure", () =>
  mockMut("UpdateUnitOfMeasure")
)
vi.mock("@/api/generated/hooks/masterData/useDeleteUnitOfMeasure", () =>
  mockMut("DeleteUnitOfMeasure")
)
vi.mock("@/api/generated/hooks/masterData/useActivateUnitOfMeasure", () =>
  mockMut("ActivateUnitOfMeasure")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivateUnitOfMeasure", () =>
  mockMut("DeactivateUnitOfMeasure")
)
vi.mock("@/api/generated/hooks/masterData/useCreateUomConversion", () =>
  mockMut("CreateUomConversion")
)
vi.mock("@/api/generated/hooks/masterData/useUpdateUomConversion", () =>
  mockMut("UpdateUomConversion")
)
vi.mock("@/api/generated/hooks/masterData/useDeleteUomConversion", () =>
  mockMut("DeleteUomConversion")
)
vi.mock("@/api/generated/hooks/masterData/useActivateUomConversion", () =>
  mockMut("ActivateUomConversion")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivateUomConversion", () =>
  mockMut("DeactivateUomConversion")
)

import type * as UomMod from "@/api/generated/hooks/masterData/useSearchUnitsOfMeasure"
import type * as ConvMod from "@/api/generated/hooks/masterData/useSearchUomConversions"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  useUnitOfMeasureMutations,
  useUnitsOfMeasureQuery,
  useUomConversionMutations,
  useUomConversionsQuery,
} from "@/hooks/use-master-data-uom"

describe("use-master-data-uom", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    invalidateLookupMock.mockReset()
    useUomMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useConvMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries units of measure and conversions with normalized filters", () => {
    renderHook(() => useUnitsOfMeasureQuery({ pageNumber: 1, keyword: " kg ", dimension: "Mass" }))
    renderHook(() =>
      useUomConversionsQuery({ pageNumber: 1, fromUomCode: "KG", toUomCode: "", isActive: false })
    )

    expect(useUomMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: "kg",
          Dimension: "Mass",
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(useConvMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          FromUomCode: "KG",
          ToUomCode: undefined,
          IsActive: false,
        },
      },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates UoM and conversion caches on mutation callbacks and reports errors", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchUnitsOfMeasureQueryKey(), {})
    qc.setQueryData(searchUomConversionsQueryKey(), {})

    renderHook(() => useUnitOfMeasureMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => useUomConversionMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateUnitOfMeasure.onSuccess?.()
      callbacks.CreateUomConversion.onSuccess?.()
      callbacks.DeactivateUomConversion.onError?.(new Error("Active link"))
    })

    expect(qc.getQueryState(searchUnitsOfMeasureQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchUomConversionsQueryKey())?.isInvalidated).toBe(true)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "unitsOfMeasure")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Action failed",
      expect.any(Error),
      "Failed to deactivate conversion."
    )
  })
})
