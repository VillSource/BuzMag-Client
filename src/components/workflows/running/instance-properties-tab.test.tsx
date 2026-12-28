// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { InstancePropertiesTab } from "./instance-properties-tab"

afterEach(() => {
  cleanup()
})

describe("InstancePropertiesTab", () => {
  it("tracks new and updated property badges across live updates and resets on instance change", () => {
    const { rerender } = render(
      <InstancePropertiesTab
        instance={{
          id: "inst-1",
          status: "Running",
          workflowState: { properties: { step: "start" } },
        }}
      />
    )
    expect(screen.getByText("Live monitoring", { exact: false })).toBeInTheDocument()
    expect(screen.queryByText("New")).not.toBeInTheDocument()

    rerender(
      <InstancePropertiesTab
        instance={{
          id: "inst-1",
          status: "Running",
          workflowState: { properties: { step: "review", reviewer: "alice" } },
        }}
      />
    )
    expect(screen.getByText("Updated")).toBeInTheDocument()
    expect(screen.getByText("New")).toBeInTheDocument()

    rerender(
      <InstancePropertiesTab
        instance={{
          id: "inst-2",
          status: "Finished",
          workflowState: { properties: { step: "done" } },
        }}
      />
    )
    expect(screen.queryByText("Updated")).not.toBeInTheDocument()
    expect(screen.queryByText("New")).not.toBeInTheDocument()
  })

  it("filters properties and toggles metadata card", async () => {
    const user = userEvent.setup()
    render(
      <InstancePropertiesTab
        instance={{
          id: "inst-1",
          status: "Finished",
          workflowState: { properties: { emptyKey: "", filledKey: "yes" } },
        }}
      />
    )

    await user.click(screen.getByRole("button", { name: "All" }))
    expect(screen.queryByText("emptyKey")).not.toBeInTheDocument()
    expect(screen.getByText("filledKey")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Instance Runtime Metadata" }))
    expect(screen.getByText("Correlation ID")).toBeInTheDocument()
    expect(screen.getByText("Active Bookmarks")).toBeInTheDocument()
  })
})
