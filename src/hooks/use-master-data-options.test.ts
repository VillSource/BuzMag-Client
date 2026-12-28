import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { invalidateMasterDataLookupCache } from "@/hooks/use-master-data-options"
import { createTestQueryClient } from "@/test/utils"

describe("invalidateMasterDataLookupCache", () => {
  it("invalidates only the specified lookup key without affecting other lookups or enums", async () => {
    const qc = createTestQueryClient()
    const countriesKey = ["master-data", "lookup", "countries", { page: 1 }]
    const currenciesKey = ["master-data", "lookup", "currencies", { page: 1 }]
    const enumKey = ["master-data", "enum", "taxTypes"]

    qc.setQueryData(countriesKey, ["TH"])
    qc.setQueryData(currenciesKey, ["THB"])
    qc.setQueryData(enumKey, ["VAT"])

    await invalidateMasterDataLookupCache(qc, "countries")

    expect(qc.getQueryState(countriesKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(currenciesKey)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(enumKey)?.isInvalidated).toBe(false)
  })

  it("invalidates all master-data lookups when lookupKey is omitted without affecting enums or unrelated keys", async () => {
    const qc = createTestQueryClient()
    const countriesKey = ["master-data", "lookup", "countries"]
    const taxCodesKey = ["master-data", "lookup", "taxCodes"]
    const enumKey = ["master-data", "enum", "taxTypes"]
    const otherKey = ["files", "owner-types"]

    qc.setQueryData(countriesKey, [])
    qc.setQueryData(taxCodesKey, [])
    qc.setQueryData(enumKey, [])
    qc.setQueryData(otherKey, [])

    await invalidateMasterDataLookupCache(qc)

    expect(qc.getQueryState(countriesKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(taxCodesKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(enumKey)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(otherKey)?.isInvalidated).toBe(false)
  })
})
