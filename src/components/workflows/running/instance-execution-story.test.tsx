// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"
import { InstanceExecutionStory } from "./instance-execution-story"

afterEach(() => {
  cleanup()
})

describe("InstanceExecutionStory", () => {
  const milestones: ExecutionStoryMilestone[] = [
    {
      id: "m1",
      order: 1,
      title: "Start Order",
      subtitle: "Triggered via API",
      status: "completed",
      nodeId: "n1",
      isLoopGroup: true,
      count: 2,
      hasSubflow: true,
      runs: [
        { id: "r1", runNumber: 1, durationMs: 50 },
        { id: "r2", runNumber: 2, durationMs: 75 },
      ],
    },
  ]

  it("renders story milestones, expands loop runs, and switches to Raw Log tab", async () => {
    const user = userEvent.setup()
    const onSelectMilestone = vi.fn()
    render(
      <InstanceExecutionStory
        milestones={milestones}
        rawJournal={[
          { id: "j1", sequence: 1, activityName: "WriteLine", activityType: "Elsa.WriteLine" },
        ]}
        selectedNodeId="n1"
        selectedEdgeId={null}
        onSelectMilestone={onSelectMilestone}
        onSelectRawActivity={vi.fn()}
        onHoverTarget={vi.fn()}
      />
    )

    expect(screen.getByText("Start Order")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Show all 2 runs" }))
    expect(screen.getByText("Run #1")).toBeInTheDocument()
    expect(screen.getByText("Run #2")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Inspect subflow & telemetry" }))
    expect(onSelectMilestone).toHaveBeenCalledWith(milestones[0])

    await user.click(screen.getByRole("button", { name: "Raw Log (1)" }))
    expect(screen.getByText("Execution Journal (1)")).toBeInTheDocument()
  })

  it("renders empty state when no milestones exist", () => {
    render(
      <InstanceExecutionStory
        milestones={[]}
        rawJournal={[]}
        selectedNodeId={null}
        selectedEdgeId={null}
        onSelectMilestone={vi.fn()}
        onSelectRawActivity={vi.fn()}
        onHoverTarget={vi.fn()}
      />
    )
    expect(screen.getByText("No execution milestones recorded yet.")).toBeInTheDocument()
  })
})
