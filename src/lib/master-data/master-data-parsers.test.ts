import { beforeEach, describe, expect, it, vi } from "vitest"

const toastAdd = vi.hoisted(() => vi.fn())

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAdd },
}))

import {
  extractMasterDataError,
  formatSeedSummary,
  notifyMasterDataError,
  notifyMasterDataSuccess,
  parseActiveFilter,
  parseMasterDataPage,
} from "@/lib/master-data/master-data-parsers"

describe("master-data-parsers (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("parseMasterDataPage", () => {
    it("applies defaults for undefined input", () => {
      expect(parseMasterDataPage(undefined, 2, 15)).toEqual({
        items: [],
        meta: {
          pageNumber: 2,
          pageSize: 15,
          totalCount: 0,
          totalPages: 0,
          hasNext: false,
          hasPrevious: false,
        },
      })
    })

    it("computes totalPages when absent and guards against non-positive page numbers/sizes", () => {
      const result = parseMasterDataPage(
        {
          items: [{ id: "1" }],
          pageNumber: 0,
          pageSize: -5,
          totalCount: "41",
          hasNext: true,
          hasPrevious: false,
        },
        1,
        20
      )
      expect(result.meta).toEqual({
        pageNumber: 1,
        pageSize: 20,
        totalCount: 41,
        totalPages: 3,
        hasNext: true,
        hasPrevious: false,
      })
    })
  })

  describe("extractMasterDataError", () => {
    it("handles strings, nested error.data, errors dictionary, and fallbacks", () => {
      expect(extractMasterDataError("Plain error")).toBe("Plain error")
      expect(extractMasterDataError({ data: { errors: { code: ["Duplicate code"] } } })).toBe(
        "Duplicate code"
      )
      expect(extractMasterDataError({ data: { detail: "Not found" } })).toBe("Not found")
      expect(extractMasterDataError({ title: "Conflict" })).toBe("Conflict")
      expect(extractMasterDataError(null, "Fallback")).toBe("Fallback")
      expect(extractMasterDataError({}, "Fallback")).toBe("Fallback")
    })
  })

  describe("toast notifiers", () => {
    it("forwards success and extracted error descriptions to toast.add", () => {
      notifyMasterDataSuccess("Saved", "Updated record")
      expect(toastAdd).toHaveBeenCalledWith({
        type: "success",
        title: "Saved",
        description: "Updated record",
      })

      notifyMasterDataError("Failed", { detail: "Denied" }, "Fallback")
      expect(toastAdd).toHaveBeenCalledWith({
        type: "error",
        title: "Failed",
        description: "Denied",
      })
    })
  })

  describe("parseActiveFilter", () => {
    it("maps active/inactive and returns undefined otherwise", () => {
      expect(parseActiveFilter("active")).toBe(true)
      expect(parseActiveFilter("inactive")).toBe(false)
      expect(parseActiveFilter("all")).toBeUndefined()
      expect(parseActiveFilter("")).toBeUndefined()
    })
  })

  describe("formatSeedSummary", () => {
    it("returns up-to-date message when all counts are zero or invalid", () => {
      expect(formatSeedSummary({})).toBe("All default master data is already up to date.")
      expect(formatSeedSummary({ countriesAdded: 0, currenciesAdded: "bad" })).toBe(
        "All default master data is already up to date."
      )
    })

    it("formats only positive counts", () => {
      expect(formatSeedSummary({ countriesAdded: 5, taxCodesAdded: "2", regionsAdded: 0 })).toBe(
        "Added 5 countries, 2 tax codes."
      )
    })
  })

  describe("exception & defect audit (black-box)", () => {
    it("rejects fractional numbers in toSafeInt-backed pagination and seed counts", () => {
      const page = parseMasterDataPage(
        { items: [], pageNumber: 1.5, pageSize: 10.5, totalCount: 3.7 },
        1,
        20
      )
      expect(Number.isInteger(page.meta.pageNumber)).toBe(true)
      expect(Number.isInteger(page.meta.pageSize)).toBe(true)
      expect(Number.isInteger(page.meta.totalCount)).toBe(true)

      expect(formatSeedSummary({ countriesAdded: 1.9 })).not.toContain("1.9")
    })

    it("skips blank strings inside errors dictionary in extractMasterDataError", () => {
      expect(
        extractMasterDataError({ errors: { code: ["   ", "Real code error"] } }, "Fallback")
      ).toBe("Real code error")
    })
  })
})
