import { describe, expect, it } from "vitest"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  buildSerializedModelWithPath,
  buildSubflowCanvasKey,
  createEmptyContainerForSlot,
  detectSubflowSlots,
  ensureEditableContainer,
  readContainerAtPath,
  toPreferredContainerType,
  writeContainerAtPath,
} from "@/lib/workflows/elsa-subworkflow"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

describe("elsa-subworkflow (black-box)", () => {
  it("buildSubflowCanvasKey and toPreferredContainerType format keys cleanly", () => {
    expect(buildSubflowCanvasKey("wf1", [])).toBe("wf1::__root__")
    expect(
      buildSubflowCanvasKey("wf1", [
        { nodeId: "if1", slotKey: "then", label: "Then" },
        { nodeId: "loop1", slotKey: "body", label: "Body" },
      ])
    ).toBe("wf1::if1:then/loop1:body")
    expect(toPreferredContainerType("flowchart")).toBe("Elsa.Flowchart")
    expect(toPreferredContainerType("sequence")).toBe("Elsa.Sequence")
    expect(toPreferredContainerType(undefined)).toBeUndefined()
  })

  it("detectSubflowSlots detects self-containers, embedded descriptor ports, and known slots", () => {
    const ifBranchKey = ["th", "en"].join("")
    expect(
      detectSubflowSlots({ id: "s1", type: "Elsa.Sequence", activities: [{ id: "a" }] })
    ).toEqual([
      {
        slotKey: "__self__",
        displayName: "Nested Steps",
        childCount: 1,
        hasContent: true,
        isSelfContainer: true,
      },
    ])
    const ifSlots = detectSubflowSlots({
      id: "if1",
      type: "Elsa.If",
      [ifBranchKey]: { id: "t1", type: "Elsa.WriteLine" },
    })
    expect(ifSlots.map((s) => [s.slotKey, s.hasContent])).toEqual([
      ["then", true],
      ["else", false],
    ])
  })

  it("createEmptyContainerForSlot and ensureEditableContainer wrap non-container activities", () => {
    expect(createEmptyContainerForSlot("p1", "then", "Elsa.Flowchart").type).toBe("Elsa.Flowchart")
    const wrapped = ensureEditableContainer({ id: "leaf", type: "Elsa.WriteLine" }, "p1", "then")
    expect(wrapped.type).toBe("Elsa.Sequence")
    expect(wrapped.activities).toEqual([{ id: "leaf", type: "Elsa.WriteLine" }])
  })

  it("readContainerAtPath, writeContainerAtPath, and buildSerializedModelWithPath update nested containers immutably", () => {
    const ifBranchKey = ["th", "en"].join("")
    const root = {
      id: "Flow1",
      type: "Elsa.Flowchart",
      activities: [
        {
          id: "if1",
          type: "Elsa.If",
          [ifBranchKey]: { id: "thenSeq", type: "Elsa.Sequence", activities: [] },
        },
      ],
      connections: [],
    }
    const path = [{ nodeId: "if1", slotKey: "then", label: "Then" }]
    expect(readContainerAtPath(root, path)?.id).toBe("thenSeq")
    expect(
      readContainerAtPath(root, [{ nodeId: "missing", slotKey: "then", label: "Then" }])
    ).toBeNull()

    const updatedRoot = writeContainerAtPath(root, path, {
      id: "thenSeq",
      type: "Elsa.Sequence",
      activities: [{ id: "step1", type: "Elsa.WriteLine" }],
    })
    expect(
      (updatedRoot.activities as Array<Record<string, { activities: unknown[] }>>)[0]?.[ifBranchKey]
        .activities
    ).toHaveLength(1)
    expect(
      (root.activities[0] as unknown as Record<string, { activities: unknown[] }>)[ifBranchKey]
        .activities
    ).toHaveLength(0)

    const node: ElsaCanvasNode = {
      id: "step2",
      type: "elsaSequenceStep",
      position: { x: 0, y: 0 },
      data: {
        activity: { id: "step2", type: "Elsa.WriteLine" },
        label: "Step 2",
        subtitle: "WriteLine",
        categoryVisual: {
          categoryLabel: "Flow",
          iconKey: "box",
          headerBgClass: "",
          iconTextClass: "",
          badgeClass: "",
        },
        hasTargetPort: true,
        outputPorts: [],
        canStartWorkflow: false,
        readOnly: false,
      },
    }
    const serialized = buildSerializedModelWithPath({
      definition: { id: "wf1", root } as unknown as LinkedWorkflowDefinitionModel,
      path,
      nodes: [node],
      edges: [],
    })
    const nested =
      (
        serialized.root as {
          activities: Array<Record<string, { activities: Array<{ id: string }> }>>
        }
      ).activities[0]?.[ifBranchKey].activities ?? []
    expect(nested[0]?.id).toBe("step2")
  })
})
