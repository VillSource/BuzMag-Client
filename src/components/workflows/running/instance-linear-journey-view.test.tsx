// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceLinearJourneyView } from "./instance-linear-journey-view"

afterEach(() => {
  cleanup()
})

describe("InstanceLinearJourneyView", () => {
  it("renders empty message when no milestones exist", () => {
    render(
      <InstanceLinearJourneyView
        milestones={[]}
        summary={{
          status: "unreached",
          headline: "",
          subtext: "",
          visitedCount: 0,
          totalCount: 0,
          unitLabel: "steps",
          journeySteps: [],
          waitingActions: [],
        }}
        viewMode="journey"
        selectedNodeId={null}
        selectedEdgeId={null}
        onChangeViewMode={vi.fn()}
        onSelectMilestone={vi.fn()}
        onSelectEdge={vi.fn()}
      />
    )
    expect(
      screen.getByText("No execution steps recorded for this workflow run yet.")
    ).toBeInTheDocument()
  })

  it("renders steps, expands loop runs, and triggers waiting action edge selection", async () => {
    const user = userEvent.setup()
    const onSelectEdge = vi.fn()
    render(
      <InstanceLinearJourneyView
        milestones={[
          {
            id: "m1",
            order: 1,
            title: "Retry API",
            status: "waiting",
            isLoopGroup: true,
            count: 2,
            runs: [{ id: "r1", runNumber: 1, durationMs: 20 }],
          },
        ]}
        summary={{
          status: "waiting",
          headline: "Waiting",
          subtext: "",
          visitedCount: 1,
          totalCount: 2,
          unitLabel: "steps",
          journeySteps: [],
          waitingActions: [
            {
              id: "w1",
              label: "Approve",
              kind: "user",
              edgeId: "e-approve",
              targetState: "Approved",
            },
          ],
        }}
        viewMode="journey"
        selectedNodeId={null}
        selectedEdgeId={null}
        onChangeViewMode={vi.fn()}
        onSelectMilestone={vi.fn()}
        onSelectEdge={onSelectEdge}
      />
    )

    await user.click(screen.getByRole("button", { name: "Expand 2 repeated runs" }))
    expect(screen.getByText("Run #1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Approve/ }))
    expect(onSelectEdge).toHaveBeenCalledWith("e-approve")
  })
})
