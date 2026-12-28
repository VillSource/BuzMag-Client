import { describe, expect, it } from "vitest"
import {
  cloneActivityJson,
  createRootContainerByKind,
  createStateJson,
  createStateTransitionItem,
  createTransitionJson,
  detectWorkflowKind,
  ensureUniqueActivityTreeIds,
  extractForkBranches,
  extractStateMeta,
  formatTransitionLabel,
  makeUniqueId,
  moveArrayItem,
  rootTypeForKind,
  stripTrailingDigits,
  workflowKindLabel,
  writeForkBranches,
} from "@/lib/workflows/elsa-multi-kind"

describe("elsa-multi-kind (black-box)", () => {
  it("maps workflow kinds, root types, labels, and starter containers", () => {
    expect(detectWorkflowKind("Elsa.Sequence")).toBe("sequence")
    expect(detectWorkflowKind("Elsa.StateMachine")).toBe("statemachine")
    expect(detectWorkflowKind("Elsa.Flowchart")).toBe("flowchart")
    expect(detectWorkflowKind(undefined)).toBe("flowchart")

    expect(rootTypeForKind("sequence")).toBe("Elsa.Sequence")
    expect(rootTypeForKind("statemachine")).toBe("Elsa.StateMachine")
    expect(rootTypeForKind("flowchart")).toBe("Elsa.Flowchart")

    expect(workflowKindLabel("sequence")).toBe("Sequence")
    expect(workflowKindLabel("statemachine")).toBe("State Machine")
    expect(workflowKindLabel("flowchart")).toBe("Flowchart")

    expect(createRootContainerByKind("sequence", "SeqA").type).toBe("Elsa.Sequence")
    expect(createRootContainerByKind("statemachine").initialState).toBe("Initial")
    expect(createRootContainerByKind("flowchart").type).toBe("Elsa.Flowchart")
  })

  it("stripTrailingDigits and makeUniqueId generate clean unique identifiers", () => {
    expect(stripTrailingDigits("Step123")).toBe("Step")
    expect(stripTrailingDigits("123")).toBe("")
    expect(makeUniqueId("Step!", new Set(["Step1", "Step2"]))).toBe("Step3")
    expect(makeUniqueId("!!!", new Set())).toBe("Item1")
  })

  it("cloneActivityJson increments id, clears nodeId, appends (Copy), and offsets position", () => {
    const src = {
      id: "Log1",
      nodeId: "wf:Log1",
      name: "Log",
      type: "Elsa.WriteLine",
      metadata: { designer: { position: { x: 100, y: 200 } } },
    }
    const clone = cloneActivityJson(src, new Set(["Log1"]), { x: 40, y: 50 })
    expect(clone.id).toBe("Log2")
    expect(clone.nodeId).toBeUndefined()
    expect(clone.name).toBe("Log (Copy)")
    expect(clone.metadata?.designer?.position).toEqual({ x: 140, y: 250 })
  })

  it("extractForkBranches and writeForkBranches handle arrays and wrapped expressions", () => {
    expect(
      extractForkBranches({ id: "f1", type: "Elsa.Fork", branches: [" A ", "", "B"] })
    ).toEqual(["A", "B"])
    expect(
      extractForkBranches({
        id: "f2",
        type: "Elsa.Fork",
        Branches: { expression: { value: ["X", "Y"] } },
      })
    ).toEqual(["X", "Y"])
    expect(writeForkBranches({ id: "f1", type: "Elsa.Fork" }, [" One ", " "]).branches).toEqual([
      "One",
    ])
  })

  it("moveArrayItem reorders immutably and ignores out-of-bounds moves", () => {
    const arr = ["a", "b", "c"]
    expect(moveArrayItem(arr, 0, "up")).toBe(arr)
    expect(moveArrayItem(arr, 2, "down")).toBe(arr)
    expect(moveArrayItem(arr, 1, "up")).toEqual(["b", "a", "c"])
    expect(moveArrayItem(arr, 0, "down")).toEqual(["b", "a", "c"])
    expect(arr).toEqual(["a", "b", "c"])
  })

  it("creates states, transitions, formats labels, extracts state meta, and deduplicates tree IDs", () => {
    expect(createStateJson(new Set(["State1"]), { x: 10.4, y: 20.6 })).toMatchObject({
      name: "State2",
      metadata: { designer: { position: { x: 10, y: 21 } } },
    })
    expect(
      createTransitionJson({ from: "A", to: "B", existingNames: new Set(["Transition1"]) }).name
    ).toBe("Transition2")
    expect(createStateTransitionItem({ source: "A", target: "B", event: "  " }).event).toBe(
      "OnEvent"
    )

    expect(formatTransitionLabel({ from: "A", to: "B", displayName: "Approve" })).toBe("Approve")
    expect(
      formatTransitionLabel({
        from: "A",
        to: "B",
        trigger: { id: "t", name: "OnClick", type: "X" },
      })
    ).toBe("OnClick")
    expect(formatTransitionLabel({ from: "A", to: "B", trigger: { id: "t", type: "X" } })).toBe(
      "Triggered"
    )
    expect(formatTransitionLabel({ from: "A", to: "B" })).toBe("Auto")

    expect(
      extractStateMeta({
        id: "s1",
        type: "Elsa.State",
        isInitial: true,
        entry: { name: "OnEnter" },
        exit: null,
      })
    ).toEqual({ isInitial: true, isFinal: false, entryName: "OnEnter", exitName: null })

    const deduped = ensureUniqueActivityTreeIds(
      {
        id: "A1",
        type: "Elsa.Sequence",
        activities: [
          { id: "A1", type: "Elsa.WriteLine" },
          { id: "", type: "Elsa.WriteLine" },
        ],
      },
      new Set(["A1"])
    )
    expect(deduped.id).toBe("A2")
    const kids = deduped.activities as Array<{ id: string }>
    expect(kids[0]?.id).toBe("A3")
    expect(kids[1]?.id).toBe("WriteLine1")
  })
})
