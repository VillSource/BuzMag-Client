// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceJournalTimeline } from "./instance-journal-timeline"

afterEach(() => {
  cleanup()
})

describe("InstanceJournalTimeline", () => {
  const records = [
    {
      id: "j1",
      sequence: 1,
      activityId: "a1",
      activityName: "Fetch User",
      activityType: "Elsa.SendHttpRequest",
      eventName: "Completed",
    },
    {
      id: "j2",
      sequence: 2,
      activityId: "a2",
      activityName: "Charge Card",
      activityType: "Elsa.Custom",
      eventName: "Faulted",
      message: "Card declined",
    },
  ]

  it("filters entries and invokes onSelectActivityNode", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <InstanceJournalTimeline
        records={records}
        selectedNodeId="a1"
        onSelectActivityNode={onSelect}
      />
    )

    expect(screen.getByText("Execution Journal (2)")).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText("Filter step events..."), "declined")
    expect(screen.queryByText("Fetch User")).not.toBeInTheDocument()
    expect(screen.getByText("Charge Card")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Charge Card/ }))
    expect(onSelect).toHaveBeenCalledWith("a2")
  })
})
