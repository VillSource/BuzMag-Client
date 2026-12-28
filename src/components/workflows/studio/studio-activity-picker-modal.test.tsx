// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ActivityPickerDialog } from "./studio-activity-picker-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

afterEach(() => {
  cleanup()
})

describe("ActivityPickerDialog", () => {
  const groups = [
    {
      category: "Events",
      items: [
        {
          typeName: "Elsa.Event",
          displayName: "Receive Event",
          kind: "Trigger",
          category: "Events",
        },
        {
          typeName: "Elsa.WriteLine",
          displayName: "Write Line",
          kind: "Action",
          category: "Console",
        },
      ],
    },
  ]

  it("filters by Triggers when preferTriggers is true and calls onPick", async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <ActivityPickerDialog
        open
        title="Trigger"
        preferTriggers
        categorizedDescriptors={groups}
        onOpenChange={onOpenChange}
        onPick={onPick}
      />
    )

    expect(screen.getByText("Receive Event")).toBeInTheDocument()
    expect(screen.queryByText("Write Line")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Triggers" }))
    expect(screen.getByText("Write Line")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Write Line/ }))
    expect(onPick).toHaveBeenCalledWith(groups[0].items[1])
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("shows empty message when search matches nothing", async () => {
    const user = userEvent.setup()
    render(
      <ActivityPickerDialog
        open
        title="Action"
        categorizedDescriptors={groups}
        onOpenChange={vi.fn()}
        onPick={vi.fn()}
      />
    )
    await user.type(screen.getByPlaceholderText("Search activities..."), "zzzz")
    expect(screen.getByText("No matching activities found.")).toBeInTheDocument()
  })
})
