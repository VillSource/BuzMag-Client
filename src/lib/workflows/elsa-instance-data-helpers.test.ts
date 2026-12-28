import { describe, expect, it } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  buildInstanceMetadataRows,
  buildPropertySnapshot,
  computePropertySnapshotDiff,
  countPayloadEntries,
  extractPropertyEntries,
  formatCopyText,
  isEmptyRecord,
} from "@/lib/workflows/elsa-instance-data-helpers"

describe("elsa-instance-data-helpers (black-box)", () => {
  it("isEmptyRecord and countPayloadEntries handle primitives, arrays, and objects", () => {
    expect(isEmptyRecord(null)).toBe(true)
    expect(isEmptyRecord("")).toBe(true)
    expect(isEmptyRecord([])).toBe(true)
    expect(isEmptyRecord({})).toBe(true)
    expect(isEmptyRecord(0)).toBe(false)
    expect(isEmptyRecord([1])).toBe(false)
    expect(isEmptyRecord({ a: 1 })).toBe(false)

    expect(countPayloadEntries(null)).toBe(0)
    expect(countPayloadEntries([1, 2, 3])).toBe(3)
    expect(countPayloadEntries({ a: 1, b: 2 })).toBe(2)
  })

  it("extractPropertyEntries and formatCopyText serialize safely", () => {
    expect(extractPropertyEntries(null)).toEqual([])
    expect(extractPropertyEntries([1, 2])).toEqual([])
    expect(extractPropertyEntries({ a: 1 })).toEqual([["a", 1]])
    expect(formatCopyText("plain")).toBe("plain")
    expect(formatCopyText({ a: 1 })).toBe('{\n  "a": 1\n}')
    expect(formatCopyText(undefined)).toBe("null")
  })

  it("buildPropertySnapshot and computePropertySnapshotDiff detect new and updated keys", () => {
    const prev = buildPropertySnapshot([
      ["a", 1],
      ["b", "same"],
    ])
    const next = buildPropertySnapshot([
      ["a", 2],
      ["b", "same"],
      ["c", true],
    ])
    const diff = computePropertySnapshotDiff(prev, next)
    expect(diff.get("a")).toBe("updated")
    expect(diff.has("b")).toBe(false)
    expect(diff.get("c")).toBe("new")
  })

  it("buildInstanceMetadataRows includes optional log sequence and parent instance rows", () => {
    const rows = buildInstanceMetadataRows({
      status: "Running",
      subStatus: "Suspended",
      version: 3,
      correlationId: "corr-1",
      parentWorkflowInstanceId: "parent-9",
      workflowState: { bookmarks: [{ id: "b1" }], executionLogSequence: 42 },
    } as unknown as WorkflowInstanceModel)

    expect(rows.find((r) => r.label === "Status")?.value).toBe("Running (Suspended)")
    expect(rows.find((r) => r.label === "Version")?.value).toBe("v3")
    expect(rows.find((r) => r.label === "Active Bookmarks")?.value).toBe("1")
    expect(rows.find((r) => r.label === "Log Sequence")?.value).toBe("42")
    expect(rows.find((r) => r.label === "Parent Instance")?.value).toBe("parent-9")
  })
})
