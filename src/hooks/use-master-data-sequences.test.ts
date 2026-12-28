// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getNumberSequenceCountersQueryKey } from "@/api/generated/hooks/masterData/useGetNumberSequenceCounters"
import { searchNumberSequenceRulesQueryKey } from "@/api/generated/hooks/masterData/useSearchNumberSequenceRules"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useRulesMock,
  useCountersMock,
  useDocTypesMock,
  invalidateLookupMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useRulesMock: vi.fn(),
    useCountersMock: vi.fn(),
    useDocTypesMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/masterData/useSearchNumberSequenceRules", async (importOriginal) => {
  const actual = await importOriginal<typeof RulesMod>()
  return { ...actual, useSearchNumberSequenceRules: useRulesMock }
})
vi.mock("@/api/generated/hooks/masterData/useGetNumberSequenceCounters", async (importOriginal) => {
  const actual = await importOriginal<typeof CountersMod>()
  return { ...actual, useGetNumberSequenceCounters: useCountersMock }
})
vi.mock("@/api/generated/hooks/masterData/useGetDocumentTypes", () => ({
  useGetDocumentTypes: useDocTypesMock,
}))

vi.mock("@/api/generated/hooks/masterData/useCreateNumberSequenceRule", () =>
  mockMut("CreateNumberSequenceRule")
)
vi.mock("@/api/generated/hooks/masterData/useUpdateNumberSequenceRule", () =>
  mockMut("UpdateNumberSequenceRule")
)
vi.mock("@/api/generated/hooks/masterData/useDeleteNumberSequenceRule", () =>
  mockMut("DeleteNumberSequenceRule")
)
vi.mock("@/api/generated/hooks/masterData/useActivateNumberSequenceRule", () =>
  mockMut("ActivateNumberSequenceRule")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivateNumberSequenceRule", () =>
  mockMut("DeactivateNumberSequenceRule")
)
vi.mock("@/api/generated/hooks/masterData/useSeedNumberSequenceCounter", () =>
  mockMut("SeedNumberSequenceCounter")
)
vi.mock("@/api/generated/hooks/masterData/usePreviewNumberSequence", () =>
  mockMut("PreviewNumberSequence")
)

import type * as CountersMod from "@/api/generated/hooks/masterData/useGetNumberSequenceCounters"
import type * as RulesMod from "@/api/generated/hooks/masterData/useSearchNumberSequenceRules"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  useMasterDataDocumentTypesQuery,
  useNumberSequenceCountersQuery,
  useNumberSequenceMutations,
  useNumberSequenceRulesQuery,
} from "@/hooks/use-master-data-sequences"

describe("use-master-data-sequences", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    invalidateLookupMock.mockReset()
    useRulesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useCountersMock.mockReset().mockReturnValue({ data: undefined })
    useDocTypesMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries rules, doc types, and disables counters when code is null", () => {
    renderHook(() =>
      useNumberSequenceRulesQuery({ pageNumber: 1, keyword: " inv ", documentTypeCode: "INV" })
    )
    renderHook(() => useNumberSequenceCountersQuery(null))
    renderHook(() => useMasterDataDocumentTypesQuery({ keyword: " po ", moduleName: " " }))

    expect(useRulesMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: "inv",
          DocumentTypeCode: "INV",
          ResetPolicy: undefined,
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(useCountersMock).toHaveBeenCalledWith(
      { path: { code: "" } },
      { query: { enabled: false, staleTime: 30_000 } }
    )
    expect(useDocTypesMock).toHaveBeenCalledWith(
      { query: { keyword: "po", moduleName: undefined } },
      { query: { staleTime: 300_000 } }
    )
  })

  it("invalidates sequence rules, lookups, and specific counter cache on mutations", () => {
    const qc = createTestQueryClient()
    const counterKey = getNumberSequenceCountersQueryKey({ path: { code: "INV" } })
    qc.setQueryData(searchNumberSequenceRulesQueryKey(), {})
    qc.setQueryData(counterKey, {})

    renderHook(() => useNumberSequenceMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateNumberSequenceRule.onSuccess?.()
      callbacks.SeedNumberSequenceCounter.onSuccess?.({}, { path: { code: "INV" } })
      callbacks.PreviewNumberSequence.onError?.(new Error("Invalid pattern"))
    })

    expect(qc.getQueryState(searchNumberSequenceRulesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(counterKey)?.isInvalidated).toBe(true)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "numberSequences")
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "documentTypes")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Preview failed",
      expect.any(Error),
      "Failed to preview sequence number."
    )
  })
})
