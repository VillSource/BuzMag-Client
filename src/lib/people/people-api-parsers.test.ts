import { describe, expect, it } from "vitest"
import {
  formatPeopleDateTime,
  formatSnapshotJson,
  getInitials,
  getWorkerLifecycleActions,
  isScheduledTransactionState,
  optionalFilterParam,
  parseUnifiedOptions,
  todayDateInputValue,
} from "@/lib/people/people-api-parsers"

describe("people-api-parsers (black-box)", () => {
  it("optionalFilterParam strips blanks and all sentinel", () => {
    expect(optionalFilterParam(undefined)).toBeUndefined()
    expect(optionalFilterParam("   ")).toBeUndefined()
    expect(optionalFilterParam("all")).toBeUndefined()
    expect(optionalFilterParam("  Active  ")).toBe("Active")
  })

  it("parseUnifiedOptions handles raw array, items, data wrappers, aliases, and fallback", () => {
    const fallback = [
      { value: "fb", label: "Fallback", description: null, disable: false, metadata: {} },
    ]
    expect(parseUnifiedOptions(null, fallback)).toBe(fallback)
    expect(parseUnifiedOptions({ items: [{ bad: true }] }, fallback)).toBe(fallback)

    const parsed = parseUnifiedOptions({
      data: [
        { code: "TH", name: "Thailand", description: "Country", disable: 1, metadata: { iso: 2 } },
        { refId: "r-1" },
      ],
    })
    expect(parsed).toEqual([
      {
        value: "TH",
        label: "Thailand",
        description: "Country",
        disable: true,
        metadata: { iso: 2 },
      },
      { value: "r-1", label: "r-1", description: null, disable: false, metadata: {} },
    ])
  })

  it("formatPeopleDateTime and todayDateInputValue handle dates", () => {
    expect(formatPeopleDateTime(null)).toBe("—")
    expect(formatPeopleDateTime("invalid")).toBe("—")
    expect(formatPeopleDateTime("2026-06-01T14:30:00Z")).toContain("2026")
    expect(todayDateInputValue()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it("getInitials handles empty, single, and multi-word names", () => {
    expect(getInitials(null)).toBe("P")
    expect(getInitials("   ")).toBe("P")
    expect(getInitials("Alice")).toBe("AL")
    expect(getInitials("Alice Marie Smith")).toBe("AS")
  })

  it("formatSnapshotJson pretty-prints valid JSON and passes invalid JSON through", () => {
    expect(formatSnapshotJson("")).toBe("—")
    expect(formatSnapshotJson(null)).toBe("—")
    expect(formatSnapshotJson('{"a":1}')).toBe('{\n  "a": 1\n}')
    expect(formatSnapshotJson("{not-json")).toBe("{not-json")
  })

  it("isScheduledTransactionState detects scheduled, pending, and future states", () => {
    expect(isScheduledTransactionState("Scheduled")).toBe(true)
    expect(isScheduledTransactionState("PENDING_APPROVAL")).toBe(true)
    expect(isScheduledTransactionState("FutureDated")).toBe(true)
    expect(isScheduledTransactionState("Effective")).toBe(false)
    expect(isScheduledTransactionState(null)).toBe(false)
  })

  it("getWorkerLifecycleActions returns status-appropriate lifecycle actions", () => {
    expect(getWorkerLifecycleActions("Terminated", false).map((a) => a.kind)).toEqual(["rehire"])
    expect(getWorkerLifecycleActions("PreHire", false).map((a) => a.kind)).toEqual([
      "cancel-pre-hire",
      "terminate",
    ])
    expect(getWorkerLifecycleActions("OnLeave", false).map((a) => a.kind)).toEqual([
      "return-leave",
      "terminate",
    ])
    expect(getWorkerLifecycleActions("Suspended", false).map((a) => a.kind)).toEqual([
      "reinstate",
      "terminate",
    ])
    expect(getWorkerLifecycleActions("Active", true).map((a) => a.kind)).toEqual([
      "confirm-probation",
      "extend-probation",
      "leave",
      "suspend",
      "terminate",
    ])
    expect(getWorkerLifecycleActions("Active", false).map((a) => a.kind)).toEqual([
      "leave",
      "suspend",
      "terminate",
    ])
  })

  describe("exception & defect audit (black-box)", () => {
    it("does not treat 'uncancelled' as a cancelled/terminated worker requiring rehire", () => {
      expect(getWorkerLifecycleActions("uncancelled", false).map((a) => a.kind)).not.toEqual([
        "rehire",
      ])
    })

    it("trims whitespace around coerced option values in parseUnifiedOptions", () => {
      const parsed = parseUnifiedOptions([{ value: "  TH  ", label: "Thailand" }])
      expect(parsed[0]?.value).toBe("TH")
    })
  })
})
