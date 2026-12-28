import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  buildFaultMessageMap,
  buildWaitingActionFromEdge,
  computeElapsedSince,
  detectWaitingActionKind,
  findInitialStateNode,
  getSlotSummaries,
  indexSummariesByActivity,
  isContainerSlot,
  isOverlayWaiting,
  lookupSlotOverlay,
  resolveEdgeFriendlyLabel,
  resolveOverlayInspectStatus,
} from "@/lib/workflows/elsa-execution-helpers"
import type {
  ActivityExecutionOverlay,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

describe("elsa-execution-helpers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("isContainerSlot detects Flowchart, Sequence, and StateMachine", () => {
    expect(isContainerSlot({ id: "1", type: "Elsa.Flowchart" })).toBe(true)
    expect(isContainerSlot({ id: "2", type: "Elsa.Sequence" })).toBe(true)
    expect(isContainerSlot({ id: "3", type: "Elsa.StateMachine" })).toBe(true)
    expect(isContainerSlot({ id: "4", type: "Elsa.WriteLine" })).toBe(false)
    expect(isContainerSlot(null)).toBe(false)
  })

  it("detectWaitingActionKind classifies timer, user, and generic event activities", () => {
    expect(detectWaitingActionKind({ id: "1", type: "Elsa.Delay" })).toBe("timer")
    expect(detectWaitingActionKind({ id: "2", type: "Elsa.Cron" })).toBe("timer")
    expect(detectWaitingActionKind({ id: "3", type: "App.UserAction" })).toBe("user")
    expect(detectWaitingActionKind({ id: "4", type: "Elsa.Event" })).toBe("event")
    expect(detectWaitingActionKind(undefined)).toBe("event")
  })

  it("lookupSlotOverlay checks id before nodeId", () => {
    const o1: ActivityExecutionOverlay = {
      activityId: "a1",
      status: "Completed",
      executionCount: 1,
      hasBookmarks: false,
      faultCount: 0,
    }
    const map = new Map([["n1", o1]])
    expect(lookupSlotOverlay(map, { id: "a1", nodeId: "n1", type: "X" })).toBe(o1)
    expect(lookupSlotOverlay(map, null)).toBeUndefined()
  })

  it("isOverlayWaiting and resolveOverlayInspectStatus apply precedence rules", () => {
    const suspended = { subStatus: "Suspended" } as WorkflowInstanceModel
    expect(isOverlayWaiting(undefined, suspended)).toBe(false)
    expect(
      isOverlayWaiting(
        {
          activityId: "a",
          status: "Running",
          executionCount: 1,
          hasBookmarks: false,
          faultCount: 0,
        },
        suspended
      )
    ).toBe(true)
    expect(
      resolveOverlayInspectStatus(
        {
          activityId: "a",
          status: "Faulted",
          executionCount: 1,
          hasBookmarks: true,
          faultCount: 1,
        },
        suspended
      )
    ).toBe("faulted")
    expect(
      resolveOverlayInspectStatus(
        {
          activityId: "a",
          status: "Running",
          executionCount: 1,
          hasBookmarks: false,
          faultCount: 0,
        },
        null
      )
    ).toBe("running")
    expect(
      resolveOverlayInspectStatus(
        {
          activityId: "a",
          status: "Canceled",
          completedCount: 1,
          executionCount: 1,
          hasBookmarks: false,
          faultCount: 0,
        },
        null
      )
    ).toBe("completed")
    expect(resolveOverlayInspectStatus(undefined, null)).toBe("unreached")
  })

  it("buildFaultMessageMap keeps first message per activityId", () => {
    const map = buildFaultMessageMap([
      { activityId: "a1", message: "First" },
      { activityId: "a1", message: "Second" },
      { activityId: "a2", message: "" },
    ])
    expect(map.get("a1")).toBe("First")
    expect(map.size).toBe(1)
  })

  it("indexSummariesByActivity and getSlotSummaries index by both activityId and activityNodeId", () => {
    const rec = { id: "r1", activityId: "a1", activityNodeId: "n1" }
    const idx = indexSummariesByActivity([rec])
    expect(getSlotSummaries(idx, { id: "a1", type: "X" })).toEqual([rec])
    expect(getSlotSummaries(idx, { id: "other", nodeId: "n1", type: "X" })).toEqual([rec])
    expect(getSlotSummaries(idx, null)).toEqual([])
  })

  it("computeElapsedSince clamps negative elapsed time to 0 and returns null for invalid dates", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-06-01T12:00:00Z"))
    expect(computeElapsedSince("2026-06-01T11:59:50Z")).toBe(10_000)
    expect(computeElapsedSince("2026-06-01T12:05:00Z")).toBe(0)
    expect(computeElapsedSince("bad")).toBeNull()
    expect(computeElapsedSince(null)).toBeNull()
  })

  it("resolveEdgeFriendlyLabel, buildWaitingActionFromEdge, and findInitialStateNode work accurately", () => {
    const edge = {
      id: "e1",
      source: "Draft",
      target: "Approved",
      data: {
        transition: {
          name: "Approve",
          from: "Draft",
          to: "Approved",
          trigger: { id: "t1", type: "App.UserAction" },
        },
      },
    } as ElsaCanvasEdge
    expect(resolveEdgeFriendlyLabel(edge)).toBe("Approve")
    expect(buildWaitingActionFromEdge(edge, "2026-06-01T00:00:00Z")).toEqual({
      id: "e1",
      label: "Approve",
      kind: "user",
      edgeId: "e1",
      targetState: "Approved",
      startedAt: "2026-06-01T00:00:00Z",
    })

    const n1 = { id: "s1", data: { stateMeta: { isInitial: false } } } as ElsaCanvasNode
    const n2 = { id: "s2", data: { stateMeta: { isInitial: true } } } as ElsaCanvasNode
    expect(findInitialStateNode([n1, n2])?.id).toBe("s2")
    expect(findInitialStateNode([n1])?.id).toBe("s1")
    expect(findInitialStateNode([])).toBeNull()
  })
})
