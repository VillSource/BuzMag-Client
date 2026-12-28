// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LabeledSelect } from "./labeled-select"

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const OPTIONS = [
  { value: "LOW", label: "Low Priority", colorHex: "#22c55e" },
  { value: "HIGH", label: "High Priority", colorHex: "#ef4444" },
  { value: "DISABLED_OPT", label: "Disabled Option", disabled: true },
]

describe("LabeledSelect", () => {
  it("shows placeholder when value is null or undefined", () => {
    render(
      <LabeledSelect
        value={null}
        onValueChange={vi.fn()}
        options={OPTIONS}
        placeholder="Choose priority"
        ariaLabel="Priority"
      />
    )
    expect(screen.getByRole("combobox", { name: "Priority" })).toHaveTextContent("Choose priority")
  })

  it("displays selected option label and calls onValueChange when selecting another option", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <LabeledSelect
        value="LOW"
        onValueChange={onValueChange}
        options={OPTIONS}
        ariaLabel="Priority"
      />
    )

    const trigger = screen.getByRole("combobox", { name: "Priority" })
    expect(trigger).toHaveTextContent("Low Priority")

    await user.click(trigger)
    await user.click(await screen.findByRole("option", { name: "High Priority" }))
    expect(onValueChange).toHaveBeenCalledWith("HIGH")
  })

  it("supports emptyOptionLabel and emits null when selected", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <LabeledSelect
        value="LOW"
        onValueChange={onValueChange}
        options={OPTIONS}
        emptyOptionLabel="None"
        ariaLabel="Priority"
      />
    )

    await user.click(screen.getByRole("combobox", { name: "Priority" }))
    await user.click(await screen.findByRole("option", { name: "None" }))
    expect(onValueChange).toHaveBeenCalledWith(null)
  })

  it("shows fallback label for emptyOptionLabel when value is empty", () => {
    render(
      <LabeledSelect
        value=""
        onValueChange={vi.fn()}
        options={OPTIONS}
        emptyOptionLabel="Unassigned"
        ariaLabel="Priority"
      />
    )
    expect(screen.getByRole("combobox", { name: "Priority" })).toHaveTextContent("Unassigned")
  })

  it("shows empty message when no options exist and no emptyOptionLabel is provided", async () => {
    const user = userEvent.setup()
    render(
      <LabeledSelect
        value={undefined}
        onValueChange={vi.fn()}
        options={[]}
        ariaLabel="Empty select"
      />
    )

    await user.click(screen.getByRole("combobox", { name: "Empty select" }))
    expect(await screen.findByText("No options available")).toBeInTheDocument()
  })

  it("formats unknown values with default or custom fallback formatter", () => {
    const { rerender } = render(
      <LabeledSelect
        value="IN_PROGRESS"
        onValueChange={vi.fn()}
        options={OPTIONS}
        ariaLabel="Status"
      />
    )
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent("In Progress")

    rerender(
      <LabeledSelect
        value="CUSTOM_VAL"
        onValueChange={vi.fn()}
        options={OPTIONS}
        ariaLabel="Status"
        formatFallbackLabel={(raw) => `Custom: ${raw}`}
      />
    )
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent("Custom: CUSTOM_VAL")
  })

  it("disables the trigger when disabled is true", () => {
    render(
      <LabeledSelect
        value="LOW"
        onValueChange={vi.fn()}
        options={OPTIONS}
        disabled
        ariaLabel="Priority"
      />
    )
    expect(screen.getByRole("combobox", { name: "Priority" })).toBeDisabled()
  })
})
