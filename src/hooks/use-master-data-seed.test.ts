// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { invalidateLookupMock, notifySuccessMock, notifyErrorMock, callbacks } = vi.hoisted(() => ({
  invalidateLookupMock: vi.fn(),
  notifySuccessMock: vi.fn(),
  notifyErrorMock: vi.fn(),
  callbacks: {} as Record<string, (...args: unknown[]) => void>,
}))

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
vi.mock("@/api/generated/hooks/masterData/useSeedMasterDataDefaults", () => ({
  useSeedMasterDataDefaults: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    Object.assign(callbacks, o.mutation)
    return { mutateAsync: vi.fn(), isPending: false }
  },
}))

import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import { useMasterDataSeed } from "@/hooks/use-master-data-seed"

describe("useMasterDataSeed", () => {
  beforeEach(() => {
    invalidateLookupMock.mockReset()
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("invalidates only master-data queries and lookup cache on seed success", () => {
    const qc = createTestQueryClient()
    const mdKey = [{ url: "/api/v1/master-data/currencies" }]
    const otherKey = [{ url: "/api/v1/chat/channels" }]
    const primitiveKey = ["simple"]
    qc.setQueryData(mdKey, [])
    qc.setQueryData(otherKey, [])
    qc.setQueryData(primitiveKey, [])

    renderHook(() => useMasterDataSeed(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.onSuccess?.({ currenciesAdded: 3 })
    })

    expect(qc.getQueryState(mdKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(otherKey)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(primitiveKey)?.isInvalidated).toBe(false)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc)
    expect(notifySuccessMock).toHaveBeenCalledWith(
      "Master data defaults seeded",
      expect.any(String)
    )
  })

  it("notifies error when seeding fails", () => {
    renderHook(() => useMasterDataSeed(), { wrapper: createQueryWrapper() })
    act(() => {
      callbacks.onError?.(new Error("Forbidden"))
    })
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Seed failed",
      expect.any(Error),
      "Failed to seed default master data."
    )
  })
})
