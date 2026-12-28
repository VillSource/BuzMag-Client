import { afterEach, describe, expect, it, vi } from "vitest"
import {
  buildExecutionOverlayMap,
  computeInstanceDurationMs,
  extractNewInstanceId,
  filterActivityExecutionsForTarget,
  formatDurationMs,
  formatRelativeTimestamp,
  parseActivityExecutions,
  parseExecutionSummaries,
  parseInstanceVariables,
  parseJournalRecords,
  parsePagedInstances,
  parseWorkflowInstanceModel,
} from "@/lib/workflows/elsa-instance-parsers"

describe("elsa-instance-parsers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("parses paged instances, instance models, summaries, executions, and variables", () => {
    expect(parsePagedInstances({ items: [{ id: "i1" }], totalCount: "7" })).toEqual({
      items: [{ id: "i1" }],
      totalCount: 7,
    })
    expect(parseWorkflowInstanceModel(null)).toBeNull()
    expect(parseWorkflowInstanceModel({})).toBeNull()
    expect(parseWorkflowInstanceModel({ id: "i1" })).toEqual({ id: "i1" })
    expect(parseExecutionSummaries([{ id: "s1" }])).toHaveLength(1)
    expect(parseActivityExecutions([{ id: "e1" }])).toHaveLength(1)
    expect(parseInstanceVariables({ variables: [{ name: "x" }] })).toEqual([{ name: "x" }])
  })

  it("filterActivityExecutionsForTarget matches by activityNodeId or activityId", () => {
    const records = [
      { id: "1", activityId: "a1", activityNodeId: "n1" },
      { id: "2", activityId: "a2", activityNodeId: "n2" },
    ]
    expect(filterActivityExecutionsForTarget(records, null, "n1")).toHaveLength(1)
    expect(filterActivityExecutionsForTarget(records, "a2", null)).toHaveLength(1)
    expect(filterActivityExecutionsForTarget(records, null, null)).toEqual([])
  })

  it("parseJournalRecords sorts ascending by sequence", () => {
    const sorted = parseJournalRecords([{ sequence: "3" }, { sequence: 1 }, { sequence: 2 }])
    expect(sorted.map((r) => Number(r.sequence))).toEqual([1, 2, 3])
  })

  it("buildExecutionOverlayMap aggregates counts, promotes highest priority status, and respects bookmarks", () => {
    const map = buildExecutionOverlayMap(
      [
        {
          activityId: "a1",
          activityNodeId: "n1",
          status: "Completed",
          startedAt: "2026-06-01T10:00:00Z",
          completedAt: "2026-06-01T10:00:02Z",
          aggregateFaultCount: 0,
        },
        {
          activityId: "a1",
          status: "Faulted",
          startedAt: "2026-06-01T09:59:00Z",
          aggregateFaultCount: 1,
        },
        {
          activityId: "a2",
          status: "Running",
          hasBookmarks: true,
        },
      ],
      [{ id: "bm1", activityId: "a1" }]
    )
    const a1 = map.get("a1")!
    expect(a1.status).toBe("Faulted")
    expect(a1.executionCount).toBe(2)
    expect(a1.completedCount).toBe(1)
    expect(a1.faultCount).toBe(1)
    expect(a1.isActivelyBookmarked).toBe(true)
    expect(a1.startedAt).toBe("2026-06-01T09:59:00Z")
    expect(map.get("n1")).toBe(a1)
    // Active bookmarks exist for a1 only, so a2 is not actively bookmarked
    expect(map.get("a2")?.isActivelyBookmarked).toBe(false)
  })

  it("formats duration, relative timestamps, and extracts new instance ids", () => {
    expect(formatDurationMs(null)).toBe("—")
    expect(formatDurationMs(Number.NaN)).toBe("—")
    expect(formatDurationMs(450)).toBe("450ms")
    expect(formatDurationMs(2500)).toBe("2.5s")
    expect(formatDurationMs(125_000)).toBe("2m 5s")

    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-06-01T12:00:00Z"))
    expect(formatRelativeTimestamp("bad")).toBe("—")
    expect(formatRelativeTimestamp("2026-06-01T11:55:00Z")).toContain("5 minutes")
    expect(computeInstanceDurationMs("2026-06-01T11:59:50Z", "2026-06-01T12:00:00Z")).toBe(10_000)

    expect(extractNewInstanceId({ workflowInstanceId: "w1" })).toBe("w1")
    expect(extractNewInstanceId({ instanceId: "w2" })).toBe("w2")
    expect(extractNewInstanceId({ workflowState: { id: "w3" } })).toBe("w3")
    expect(extractNewInstanceId({ id: "w4" })).toBe("w4")
    expect(extractNewInstanceId(null)).toBeNull()
  })
})
