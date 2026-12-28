// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceStatusJourneyBar } from "./instance-status-journey-bar"

afterEach(() => {
  cleanup()
})

describe("InstanceStatusJourneyBar", () => {
  it("returns null when totalCount is 0 or no journey steps exist", () => {
    const { container } = render(
      <InstanceStatusJourneyBar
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
        selectedNodeId={null}
        onSelectNode={vi.fn()}
        onHoverTarget={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders journey step pills and handles click and hover", async () => {
    const user = userEvent.setup()
    const onSelectNode = vi.fn()
    const onHoverTarget = vi.fn()
    render(
      <InstanceStatusJourneyBar
        summary={{
          status: "waiting",
          headline: "Waiting",
          subtext: "On approval",
          visitedCount: 2,
          totalCount: 3,
          unitLabel: "steps",
          waitingActions: [],
          journeySteps: [
            { id: "s1", order: 1, nodeId: "n1", label: "Init", status: "completed", visitCount: 1 },
            { id: "s2", order: 2, nodeId: "n2", label: "Retry", status: "waiting", visitCount: 2 },
          ],
        }}
        selectedNodeId="n2"
        onSelectNode={onSelectNode}
        onHoverTarget={onHoverTarget}
      />
    )
    const retryBtn = screen.getByRole("button", { name: /Retry/ })
    await user.hover(retryBtn)
    expect(onHoverTarget).toHaveBeenCalledWith({ nodeId: "n2" })
    await user.click(retryBtn)
    expect(onSelectNode).toHaveBeenCalledWith("n2")
    expect(screen.getByText("×2")).toBeInTheDocument()
  })
})
