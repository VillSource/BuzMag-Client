// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceExecutionTopBar } from "./instance-execution-top-bar"

afterEach(() => {
  cleanup()
})

describe("InstanceExecutionTopBar", () => {
  const baseSummary = {
    status: "waiting" as const,
    headline: "Waiting",
    subtext: "Awaiting approval",
    visitedCount: 2,
    totalCount: 5,
    unitLabel: "steps",
    currentNodeId: "n2",
    journeySteps: [],
    waitingActions: [],
  }

  it("renders title, controls, and fires top bar actions", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    const onFocusActive = vi.fn()
    const onCancel = vi.fn()
    const onExport = vi.fn()
    const onRefresh = vi.fn()

    render(
      <InstanceExecutionTopBar
        instance={{
          id: "inst-123",
          name: "Onboarding Run",
          status: "Running",
          version: 3,
          incidentCount: 2,
        }}
        summary={baseSummary}
        subflowPath={[]}
        activeKind="flowchart"
        isMobile={false}
        autoPoll
        showJournal
        showInspector={false}
        onBack={onBack}
        onNavigateSubflow={vi.fn()}
        onFocusActive={onFocusActive}
        onToggleAutoPoll={vi.fn()}
        onRefresh={onRefresh}
        onOpenDefinition={vi.fn()}
        onCancel={onCancel}
        onExport={onExport}
        onToggleJournal={vi.fn()}
        onToggleInspector={vi.fn()}
        onToggleData={vi.fn()}
      />
    )

    expect(screen.getByText("Onboarding Run")).toBeInTheDocument()
    expect(screen.getByText("2/5 steps")).toBeInTheDocument()

    await user.click(screen.getByTitle("Back to Running"))
    await user.click(screen.getByRole("button", { name: "Focus" }))
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await user.click(screen.getByTitle("Refresh telemetry"))
    await user.click(screen.getByTitle("Export instance JSON"))

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(onFocusActive).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(onExport).toHaveBeenCalledTimes(1)
  })

  it("renders subflow breadcrumb and navigates back to parent", async () => {
    const user = userEvent.setup()
    const onNavigateSubflow = vi.fn()
    render(
      <InstanceExecutionTopBar
        instance={{ id: "inst-1", name: "Parent", status: "Finished" }}
        summary={{ ...baseSummary, totalCount: 0 }}
        subflowPath={[{ ownerKind: "node", nodeId: "n1", slotKey: "body", label: "Child Flow" }]}
        activeKind="sequence"
        isMobile={false}
        autoPoll={false}
        onBack={vi.fn()}
        onNavigateSubflow={onNavigateSubflow}
        onFocusActive={vi.fn()}
        onToggleAutoPoll={vi.fn()}
        onRefresh={vi.fn()}
        onCancel={vi.fn()}
        onExport={vi.fn()}
      />
    )
    expect(screen.getByText("Child Flow")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Parent" }))
    expect(onNavigateSubflow).toHaveBeenCalledWith(-1)
  })
})
