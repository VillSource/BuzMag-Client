import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import {
  filterLeaveDayPortionsByMeta,
  readLeaveTypeMetadata,
  type LeaveTypeLookupMeta,
} from "@/hooks/use-leave-options"

function makeOption(value: string, metadata: object = {}, label = value): UnifiedOptionItemDto {
  return {
    value,
    label,
    description: null,
    disable: false,
    metadata,
  }
}

describe("readLeaveTypeMetadata", () => {
  it("returns null for null or undefined option", () => {
    expect(readLeaveTypeMetadata(null)).toBeNull()
    expect(readLeaveTypeMetadata(undefined)).toBeNull()
  })

  it("applies defaults when metadata is empty", () => {
    expect(readLeaveTypeMetadata(makeOption("ANNUAL", {}))).toEqual({
      allowFullDay: true,
      allowHalfDay: false,
      allowHour: false,
      requiresAttachment: false,
      isPaid: false,
      isCompOff: false,
    })
  })

  it("reads explicit boolean metadata flags accurately", () => {
    const meta = readLeaveTypeMetadata(
      makeOption("SICK", {
        allowFullDay: false,
        allowHalfDay: true,
        allowHour: true,
        requiresAttachment: true,
        isPaid: true,
        isCompOff: true,
      })
    )
    expect(meta).toEqual({
      allowFullDay: false,
      allowHalfDay: true,
      allowHour: true,
      requiresAttachment: true,
      isPaid: true,
      isCompOff: true,
    })
  })

  it("interprets string 'false' metadata flags as false rather than truthy strings", () => {
    const meta = readLeaveTypeMetadata(
      makeOption("CASUAL", {
        allowFullDay: "false",
        allowHalfDay: "false",
        allowHour: "false",
        requiresAttachment: "false",
        isPaid: "false",
        isCompOff: "false",
      })
    )
    expect(meta).toEqual({
      allowFullDay: false,
      allowHalfDay: false,
      allowHour: false,
      requiresAttachment: false,
      isPaid: false,
      isCompOff: false,
    })
  })

  it("handles malformed null metadata without throwing", () => {
    const option = {
      value: "BAD",
      label: "Bad",
      description: null,
      disable: false,
      metadata: null as unknown as object,
    }
    expect(readLeaveTypeMetadata(option)).toEqual({
      allowFullDay: true,
      allowHalfDay: false,
      allowHour: false,
      requiresAttachment: false,
      isPaid: false,
      isCompOff: false,
    })
  })
})

describe("filterLeaveDayPortionsByMeta", () => {
  const portions = [
    makeOption("FULL_DAY", {}, "Full Day"),
    makeOption("FIRST_HALF", {}, "First Half"),
    makeOption("SECOND_HALF", {}, "Second Half"),
    makeOption("HOURS", {}, "Hours"),
    makeOption("HOURLY", {}, "Hourly"),
  ]

  const baseMeta: LeaveTypeLookupMeta = {
    allowFullDay: true,
    allowHalfDay: false,
    allowHour: false,
    requiresAttachment: false,
    isPaid: true,
    isCompOff: false,
  }

  it("returns a shallow copy of all options when meta is null", () => {
    const result = filterLeaveDayPortionsByMeta(portions, null)
    expect(result).toEqual(portions)
    expect(result).not.toBe(portions)
  })

  it("filters to FULL_DAY only when only allowFullDay is enabled", () => {
    const result = filterLeaveDayPortionsByMeta(portions, baseMeta)
    expect(result.map((o) => o.value)).toEqual(["FULL_DAY"])
  })

  it("filters to HOURS and HOURLY when only allowHour is enabled", () => {
    const result = filterLeaveDayPortionsByMeta(portions, {
      ...baseMeta,
      allowFullDay: false,
      allowHour: true,
    })
    expect(result.map((o) => o.value)).toEqual(["HOURS", "HOURLY"])
  })

  it("filters to half-day portions when only allowHalfDay is enabled", () => {
    const result = filterLeaveDayPortionsByMeta(portions, {
      ...baseMeta,
      allowFullDay: false,
      allowHalfDay: true,
    })
    expect(result.map((o) => o.value)).toEqual(["FIRST_HALF", "SECOND_HALF"])
  })

  it("returns an empty array when all permission flags are false", () => {
    const result = filterLeaveDayPortionsByMeta(portions, {
      ...baseMeta,
      allowFullDay: false,
    })
    expect(result).toEqual([])
  })

  it("returns an empty array when the available options are unrecognized", () => {
    expect(filterLeaveDayPortionsByMeta([makeOption("CUSTOM_UNSUPPORTED")], baseMeta)).toEqual([])
  })

  it("returns an empty array for empty options", () => {
    expect(filterLeaveDayPortionsByMeta([], baseMeta)).toEqual([])
  })

  it("matches day-portion codes case-insensitively without falling into half-day bucket", () => {
    const lowercase = [makeOption("full_day"), makeOption("hours")]
    const result = filterLeaveDayPortionsByMeta(lowercase, baseMeta)
    expect(result.map((o) => o.value)).toEqual(["full_day"])
  })

  it("does not misclassify unknown portion values as half-day when only allowHalfDay is true", () => {
    const withUnknown = [makeOption("FIRST_HALF"), makeOption("CUSTOM_UNSUPPORTED")]
    const result = filterLeaveDayPortionsByMeta(withUnknown, {
      ...baseMeta,
      allowFullDay: false,
      allowHalfDay: true,
    })
    expect(result.map((o) => o.value)).toEqual(["FIRST_HALF"])
  })
})
