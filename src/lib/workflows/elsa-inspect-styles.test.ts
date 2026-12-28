import { describe, expect, it } from "vitest"
import {
  resolveEdgeBadgeTone,
  resolveEdgeStrokeStyle,
  resolveInspectAccentClass,
  resolveInspectCardClass,
} from "@/lib/workflows/elsa-inspect-styles"

describe("elsa-inspect-styles (black-box)", () => {
  it("resolveInspectAccentClass and resolveInspectCardClass apply highlight and hover styles", () => {
    expect(resolveInspectAccentClass("faulted")).toBe("bg-destructive")
    expect(
      resolveInspectCardClass({
        meta: { status: "completed", visitCount: 1 },
        highlighted: true,
      })
    ).toContain("border-primary")
    expect(
      resolveInspectCardClass({
        meta: { status: "completed", visitCount: 1, isHovered: true },
        highlighted: false,
      })
    ).toContain("ring-primary/50")
    expect(
      resolveInspectCardClass({
        meta: { status: "unreached", visitCount: 0 },
        highlighted: false,
      })
    ).toContain("opacity-55")
  })

  it("resolveEdgeStrokeStyle handles legacy and inspect metadata states", () => {
    expect(resolveEdgeStrokeStyle({ hasFaultedSubflow: true }, false).stroke).toBe(
      "var(--destructive)"
    )
    expect(resolveEdgeStrokeStyle({ isActiveRunningPath: true }, false).stroke).toBe("#0ea5e9")
    expect(resolveEdgeStrokeStyle({ isExecutedPath: true }, false).stroke).toBe("#10b981")
    expect(resolveEdgeStrokeStyle(undefined, true).stroke).toBe("var(--primary)")

    expect(
      resolveEdgeStrokeStyle({ inspectMeta: { status: "waiting", displayLabel: "Wait" } }, false)
    ).toMatchObject({ stroke: "#0ea5e9", strokeDasharray: "6 4", opacity: 1 })
    expect(
      resolveEdgeStrokeStyle({ inspectMeta: { status: "unreached", displayLabel: "No" } }, false)
    ).toMatchObject({ strokeDasharray: "4 4", opacity: 0.35 })
    expect(
      resolveEdgeStrokeStyle(
        { inspectMeta: { status: "taken", displayLabel: "Ok", isHovered: true } },
        false
      ).strokeWidth
    ).toBeCloseTo(3.1)
  })

  it("resolveEdgeBadgeTone prioritizes selected > inspect > fault > executed > default", () => {
    expect(
      resolveEdgeBadgeTone({
        inspect: { status: "taken", displayLabel: "Ok" },
        selected: true,
        isExecuted: true,
        hasFault: true,
      })
    ).toContain("border-primary")
    expect(
      resolveEdgeBadgeTone({
        inspect: { status: "faulted", displayLabel: "Err", isHovered: true },
        selected: false,
        isExecuted: false,
        hasFault: false,
      })
    ).toContain("scale-105")
    expect(resolveEdgeBadgeTone({ selected: false, isExecuted: false, hasFault: true })).toContain(
      "text-destructive"
    )
    expect(resolveEdgeBadgeTone({ selected: false, isExecuted: true, hasFault: false })).toContain(
      "emerald"
    )
    expect(resolveEdgeBadgeTone({ selected: false, isExecuted: false, hasFault: false })).toContain(
      "text-muted-foreground"
    )
  })
})
