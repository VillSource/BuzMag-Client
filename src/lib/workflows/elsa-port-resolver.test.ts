import { describe, expect, it } from "vitest"
import {
  extractSwitchCases,
  resolveActivityPorts,
  resolveCategoryVisual,
} from "@/lib/workflows/elsa-port-resolver"

describe("elsa-port-resolver (black-box)", () => {
  it("resolveCategoryVisual matches domain regexes, Trigger fallback, and generic default", () => {
    expect(resolveCategoryVisual("HTTP Endpoints").iconKey).toBe("globe")
    expect(resolveCategoryVisual("Branching").iconKey).toBe("git-branch")
    expect(resolveCategoryVisual("Loops").iconKey).toBe("repeat")
    expect(resolveCategoryVisual("Schedule").iconKey).toBe("clock")
    expect(resolveCategoryVisual("Console").iconKey).toBe("terminal")
    expect(resolveCategoryVisual("Email").iconKey).toBe("mail")
    expect(resolveCategoryVisual("JavaScript").iconKey).toBe("code")
    expect(resolveCategoryVisual("Database").iconKey).toBe("database")
    expect(resolveCategoryVisual("Custom", "Trigger").iconKey).toBe("zap")
    expect(resolveCategoryVisual("Unknown", "Task").iconKey).toBe("box")
  })

  it("extractSwitchCases handles raw arrays and wrapped expressions", () => {
    expect(
      extractSwitchCases({
        id: "s1",
        type: "Elsa.Switch",
        cases: [{ label: "A", condition: { type: "Liquid", value: "true" } }, { Label: "  " }],
      })
    ).toEqual([{ label: "A", condition: { type: "Liquid", value: "true" } }])

    expect(
      extractSwitchCases({
        id: "s2",
        type: "Elsa.Switch",
        Cases: { expression: { value: [{ Label: "B" }] } },
      })
    ).toEqual([{ label: "B", condition: { type: "JavaScript", value: "true" } }])
  })

  it("resolveActivityPorts handles start triggers, terminals, dynamic switch/fork ports, and Done fallback", () => {
    expect(
      resolveActivityPorts(
        { id: "t1", type: "Elsa.Timer" },
        { kind: "Trigger", isStart: true, ports: [{ name: "Done", type: "Flow" }] }
      )
    ).toEqual({
      hasTargetPort: false,
      outputPorts: [{ name: "Done", displayName: "Done", tone: "default" }],
    })

    expect(resolveActivityPorts({ id: "end", type: "Elsa.End" }, { isTerminal: true })).toEqual({
      hasTargetPort: true,
      outputPorts: [],
    })

    const sw = resolveActivityPorts(
      {
        id: "sw1",
        type: "Elsa.Switch",
        cases: [{ label: "Approved" }, { label: "Rejected" }],
      },
      { ports: [{ name: "Body", type: "Embedded" }] }
    )
    expect(sw.outputPorts).toEqual([
      { name: "Approved", displayName: "Approved", tone: "success" },
      { name: "Rejected", displayName: "Rejected", tone: "danger" },
      { name: "Default", displayName: "Default", tone: "warning" },
    ])

    const fork = resolveActivityPorts({
      id: "f1",
      type: "Elsa.Fork",
      branches: ["B1", "B2"],
      outcomes: ["Timeout"],
    })
    expect(fork.outputPorts.map((p) => [p.name, p.tone])).toEqual([
      ["B1", "default"],
      ["B2", "default"],
      ["Timeout", "warning"],
    ])

    expect(resolveActivityPorts({ id: "x", type: "Elsa.Noop" }).outputPorts).toEqual([
      { name: "Done", displayName: "Done", tone: "default" },
    ])
  })
})
