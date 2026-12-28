// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CollapsibleJsonBlock,
  RunOverviewSection,
  WaitingActionsCard,
} from "./instance-run-overview"

afterEach(() => {
  cleanup()
})

describe("CollapsibleJsonBlock", () => {
  it("returns null for null/undefined/empty objects and renders JSON otherwise", () => {
    const { container, rerender } = render(<CollapsibleJsonBlock title="In" payload={{}} />)
    expect(container).toBeEmptyDOMElement()

    rerender(<CollapsibleJsonBlock title="In" payload={{ a: 1 }} />)
    expect(screen.getByText("In")).toBeInTheDocument()
    expect(screen.getByText(/"a": 1/)).toBeInTheDocument()
  })
})

describe("WaitingActionsCard", () => {
  it("invokes onSelectEdge when clicking a waiting action", async () => {
    const user = userEvent.setup()
    const onSelectEdge = vi.fn()
    render(
      <WaitingActionsCard
        actions={[
          { id: "a1", label: "Sign", kind: "user", edgeId: "e-sign", targetState: "Signed" },
        ]}
        onSelectEdge={onSelectEdge}
      />
    )
    await user.click(screen.getByRole("button", { name: /Sign/ }))
    expect(onSelectEdge).toHaveBeenCalledWith("e-sign")
  })
})

describe("RunOverviewSection", () => {
  it("toggles empty variables/properties and raw workflow I/O", async () => {
    const user = userEvent.setup()
    render(
      <RunOverviewSection
        instance={{
          id: "i1",
          workflowState: {
            incidents: [{ activityId: "a1", activityType: "Elsa.Http", message: "Boom" }],
            properties: { blankProp: "", realProp: "ok" },
            input: { orderId: 7 },
          },
        }}
        summary={{
          status: "faulted",
          headline: "Failed",
          subtext: "Step threw",
          visitedCount: 1,
          totalCount: 3,
          unitLabel: "steps",
          journeySteps: [],
          waitingActions: [],
        }}
        variables={[
          { id: "v1", name: "EmptyVar", value: "" },
          { id: "v2", name: "FilledVar", value: "abc" },
        ]}
      />
    )

    expect(screen.getByText("Boom")).toBeInTheDocument()
    expect(screen.getByText("FilledVar")).toBeInTheDocument()
    expect(screen.queryByText("EmptyVar")).not.toBeInTheDocument()

    const showButtons = screen.getAllByRole("button", { name: "Show empty" })
    await user.click(showButtons[0])
    expect(screen.getByText("EmptyVar")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Raw Workflow Input & Output" }))
    expect(screen.getByText("Workflow Input")).toBeInTheDocument()
  })
})
