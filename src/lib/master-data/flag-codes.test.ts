import { describe, expect, it } from "vitest"
import {
  resolveCountryFlagCode,
  resolveCurrencyFlagCode,
  resolveLanguageFlagCode,
  resolveMasterDataFlagCode,
} from "@/lib/master-data/flag-codes"

describe("flag-codes (black-box)", () => {
  it("resolveCountryFlagCode validates direct ISO alpha-2 codes and hyphenated prefixes", () => {
    expect(resolveCountryFlagCode("us")).toBe("US")
    expect(resolveCountryFlagCode("  th-TH  ")).toBe("TH")
    expect(resolveCountryFlagCode("ZZ")).toBeNull()
    expect(resolveCountryFlagCode("")).toBeNull()
    expect(resolveCountryFlagCode(null)).toBeNull()
  })

  it("resolveLanguageFlagCode prioritizes region subtag then base language map", () => {
    expect(resolveLanguageFlagCode("en-US")).toBe("US")
    expect(resolveLanguageFlagCode("en_GB")).toBe("GB")
    expect(resolveLanguageFlagCode("en")).toBe("GB")
    expect(resolveLanguageFlagCode("ja")).toBe("JP")
    expect(resolveLanguageFlagCode("fil")).toBe("PH")
    expect(resolveLanguageFlagCode("   ")).toBeNull()
    expect(resolveLanguageFlagCode(undefined)).toBeNull()
  })

  it("resolveCurrencyFlagCode applies explicit overrides, nulls non-country codes, and slices prefix", () => {
    expect(resolveCurrencyFlagCode("eur")).toBe("EU")
    expect(resolveCurrencyFlagCode("XAF")).toBe("CM")
    expect(resolveCurrencyFlagCode("XAU")).toBeNull()
    expect(resolveCurrencyFlagCode("XXX")).toBeNull()
    expect(resolveCurrencyFlagCode("USD")).toBe("US")
    expect(resolveCurrencyFlagCode("THB")).toBe("TH")
    expect(resolveCurrencyFlagCode("A")).toBeNull()
    expect(resolveCurrencyFlagCode(null)).toBeNull()
  })

  it("resolveMasterDataFlagCode dispatches by kind", () => {
    expect(resolveMasterDataFlagCode("country", "jp")).toBe("JP")
    expect(resolveMasterDataFlagCode("language", "ko")).toBe("KR")
    expect(resolveMasterDataFlagCode("currency", "EUR")).toBe("EU")
  })
})
