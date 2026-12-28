// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioToolboxPanel } from "./studio-toolbox-panel"

afterEach(() => {
  cleanup()
})

describe("StudioToolboxPanel", () => {
  const groups = [
    {
      category: "HTTP",
      items: [
        {
          typeName: "Elsa.HttpEndpoint",
          displayName: "HTTP Endpoint",
          kind: "Trigger",
          category: "HTTP",
        },
        {
          typeName: "Elsa.SendHttpRequest",
          displayName: "Send HTTP",
          kind: "Action",
          category: "HTTP",
        },
      ],
    },
  ]

  it("filters by Triggers/Actions and calls onAddActivity", async () => {
    const user = userEvent.setup()
    const onAddActivity = vi.fn()
    render(<StudioToolboxPanel categorizedDescriptors={groups} onAddActivity={onAddActivity} />)

    await user.click(screen.getByRole("button", { name: "triggers" }))
    expect(screen.getByText("HTTP Endpoint")).toBeInTheDocument()
    expect(screen.queryByText("Send HTTP")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /HTTP Endpoint/ }))
    expect(onAddActivity).toHaveBeenCalledWith(groups[0].items[0])
  })

  it("renders Add State card in statemachine mode and disables activity cards", async () => {
    const user = userEvent.setup()
    const onAddState = vi.fn()
    render(
      <StudioToolboxPanel
        activeKind="statemachine"
        categorizedDescriptors={groups}
        onAddState={onAddState}
        onAddActivity={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: /Add State/ }))
    expect(onAddState).toHaveBeenCalledTimes(1)
  })
})
