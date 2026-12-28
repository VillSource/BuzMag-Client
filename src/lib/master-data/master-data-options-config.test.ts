import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  getAccessToken: vi.fn().mockResolvedValue(null),
}))

import {
  getMasterDataEnumQueryKey,
  getMasterDataLookupQueryKey,
  MASTER_DATA_ENUM_FETCHERS,
  MASTER_DATA_LOOKUP_FETCHERS,
  MASTER_DATA_LOOKUP_PAGE_SIZE,
} from "@/lib/master-data/master-data-options-config"

describe("master-data-options-config (black-box)", () => {
  it("builds stable enum and lookup query keys with defaults", () => {
    expect(getMasterDataEnumQueryKey("taxTypes")).toEqual(["master-data", "enum", "taxTypes", ""])
    expect(getMasterDataEnumQueryKey("holidayTypes", "pub")).toEqual([
      "master-data",
      "enum",
      "holidayTypes",
      "pub",
    ])
    expect(getMasterDataLookupQueryKey("countries")).toEqual([
      "master-data",
      "lookup",
      "countries",
      {},
      "",
      MASTER_DATA_LOOKUP_PAGE_SIZE,
    ])
    expect(
      getMasterDataLookupQueryKey("regions", {
        keyword: "bkk",
        filters: { CountryCode: "TH" },
        pageSize: 50,
      })
    ).toEqual(["master-data", "lookup", "regions", { CountryCode: "TH" }, "bkk", 50])
  })

  it("exposes callable fetchers for all configured enum and lookup keys", () => {
    for (const fn of Object.values(MASTER_DATA_ENUM_FETCHERS)) {
      expect(typeof fn).toBe("function")
    }
    for (const fn of Object.values(MASTER_DATA_LOOKUP_FETCHERS)) {
      expect(typeof fn).toBe("function")
    }
  })
})
