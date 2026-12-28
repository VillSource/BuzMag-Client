import { describe, expect, it } from "vitest"
import {
  readStateMachineSlot,
  switchContainerKind,
  writeStateMachineSlot,
} from "@/lib/workflows/elsa-subworkflow-sm"

describe("elsa-subworkflow-sm (black-box)", () => {
  it("switchContainerKind converts between Sequence and Flowchart preserving or chaining connections", () => {
    const seq = {
      type: "Elsa.Sequence",
      activities: [{ id: "a" }, { id: "b" }],
    }
    const flow = switchContainerKind(seq, "flowchart")
    expect(flow.type).toBe("Elsa.Flowchart")
    expect(flow.connections).toEqual([
      { source: { activity: "a", port: "Done" }, target: { activity: "b", port: "In" } },
    ])

    const backToSeq = switchContainerKind(flow, "sequence")
    expect(backToSeq.type).toBe("Elsa.Sequence")
    expect("connections" in backToSeq).toBe(false)
  })

  it("readStateMachineSlot and writeStateMachineSlot handle state entry/exit and transition slots immutably", () => {
    const sm = {
      type: "Elsa.StateMachine",
      states: [{ name: "Draft", entry: { id: "e1" } }],
      transitions: [{ name: "Submit", from: "Draft", to: "Review", action: { id: "act1" } }],
    }

    expect(
      readStateMachineSlot(sm, {
        ownerKind: "state",
        nodeId: "Draft",
        slotKey: "entry",
        label: "Entry",
      })
    ).toEqual({ id: "e1" })
    expect(
      readStateMachineSlot(sm, {
        ownerKind: "transition",
        nodeId: "sm-edge:0:Submit",
        slotKey: "action",
        label: "Action",
      })
    ).toEqual({ id: "act1" })

    const updatedState = writeStateMachineSlot(
      sm,
      { ownerKind: "state", nodeId: "Draft", slotKey: "exit", label: "Exit" },
      { id: "exitNew" }
    )
    expect((updatedState.states as Array<Record<string, unknown>>)[0]?.exit).toEqual({
      id: "exitNew",
    })
    expect((sm.states[0] as Record<string, unknown>).exit).toBeUndefined()

    const updatedTrans = writeStateMachineSlot(
      sm,
      { ownerKind: "transition", nodeId: "Submit", slotKey: "trigger", label: "Trigger" },
      { id: "trigNew" }
    )
    expect((updatedTrans.transitions as Array<Record<string, unknown>>)[0]?.trigger).toEqual({
      id: "trigNew",
    })
  })
})
