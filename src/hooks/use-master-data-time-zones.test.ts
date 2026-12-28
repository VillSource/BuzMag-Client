// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { useSearchTimeZonesMock } = vi.hoisted(() => ({
  useSearchTimeZonesMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/api/generated/hooks/masterData/useSearchTimeZones", () => ({
  useSearchTimeZones: useSearchTimeZonesMock,
}))

import { useTimeZonesQuery } from "@/hooks/use-master-data-time-zones"

describe("useTimeZonesQuery", () => {
  beforeEach(() => {
    useSearchTimeZonesMock.mockReset().mockReturnValue({
      data: { items: [{ ianaId: "UTC" }], totalCount: 1 },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps time zone filters with trimmed keyword and default pageSize", () => {
    const { result } = renderHook(() =>
      useTimeZonesQuery({
        pageNumber: 1,
        keyword: "  utc  ",
        countryCode: "GB",
        supportsDaylightSaving: true,
        baseUtcOffsetMinutes: 0,
        isActive: true,
      })
    )

    expect(result.current.items).toHaveLength(1)
    expect(useSearchTimeZonesMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: "utc",
          CountryCode: "GB",
          SupportsDaylightSaving: true,
          BaseUtcOffsetMinutes: 0,
          IsActive: true,
        },
      },
      { query: { staleTime: 300_000 } }
    )
  })

  it("converts empty keyword and null countryCode to undefined", () => {
    renderHook(() =>
      useTimeZonesQuery({ pageNumber: 2, pageSize: 10, keyword: "   ", countryCode: null })
    )
    expect(useSearchTimeZonesMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 2,
          PageSize: 10,
          Keyword: undefined,
          CountryCode: undefined,
          SupportsDaylightSaving: undefined,
          BaseUtcOffsetMinutes: undefined,
          IsActive: undefined,
        },
      },
      { query: { staleTime: 300_000 } }
    )
  })
})
