// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OptionSelectTrigger } from "./option-select-trigger"

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const LABEL_MAP = new Map<string, string>([
  ["us", "United States"],
  ["gb", "United Kingdom"],
  ["de", "Germany"],
])

describe("OptionSelectTrigger", () => {
  it("renders single placeholder when no value is selected", () => {
    render(
      <OptionSelectTrigger
        open={false}
        clearable
        hasValue={false}
        multiple={false}
        singleValue={null}
        multiValues={[]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Select country"
        ariaLabel="Country"
        onClear={vi.fn()}
        onRemoveTag={vi.fn()}
      />
    )

    const trigger = screen.getByRole("button", { name: "Country" })
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox")
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(screen.getByText("Select country")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear selection" })).not.toBeInTheDocument()
  })

  it("renders single label with prefix and falls back to raw value when missing from labelMap", () => {
    const { rerender } = render(
      <OptionSelectTrigger
        open
        clearable
        hasValue
        multiple={false}
        singleValue="us"
        multiValues={[]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Select country"
        ariaLabel="Country"
        renderValuePrefix={(val) => <span data-testid="prefix">{val}</span>}
        onClear={vi.fn()}
        onRemoveTag={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Country" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("United States")).toBeInTheDocument()
    expect(screen.getByTestId("prefix")).toHaveTextContent("us")

    rerender(
      <OptionSelectTrigger
        open={false}
        clearable
        hasValue
        multiple={false}
        singleValue="xx"
        multiValues={[]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Select country"
        ariaLabel="Country"
        onClear={vi.fn()}
        onRemoveTag={vi.fn()}
      />
    )
    expect(screen.getByText("xx")).toBeInTheDocument()
  })

  it("renders multi tags up to maxVisibleTags with overflow badge and removes tag", async () => {
    const user = userEvent.setup()
    const onRemoveTag = vi.fn()
    const onClear = vi.fn()
    const onTriggerClick = vi.fn()

    render(
      <OptionSelectTrigger
        open={false}
        clearable
        hasValue
        multiple
        singleValue={null}
        multiValues={["us", "gb", "de"]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Select countries"
        ariaLabel="Countries"
        onClick={onTriggerClick}
        onClear={onClear}
        onRemoveTag={onRemoveTag}
      />
    )

    expect(screen.getByText("United States")).toBeInTheDocument()
    expect(screen.getByText("United Kingdom")).toBeInTheDocument()
    expect(screen.queryByText("Germany")).not.toBeInTheDocument()
    expect(screen.getByText("+1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove United States" }))
    expect(onRemoveTag).toHaveBeenCalledWith("us")
    expect(onTriggerClick).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Clear selection" }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it("renders placeholder in multi mode when values array is empty", () => {
    render(
      <OptionSelectTrigger
        open={false}
        clearable
        hasValue={false}
        multiple
        singleValue={null}
        multiValues={[]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Pick many"
        ariaLabel="Countries"
        onClear={vi.fn()}
        onRemoveTag={vi.fn()}
      />
    )
    expect(screen.getByText("Pick many")).toBeInTheDocument()
  })

  it("hides remove and clear buttons when disabled", () => {
    render(
      <OptionSelectTrigger
        open={false}
        disabled
        clearable
        hasValue
        multiple
        singleValue={null}
        multiValues={["us"]}
        maxVisibleTags={2}
        labelMap={LABEL_MAP}
        placeholder="Pick many"
        ariaLabel="Countries"
        onClear={vi.fn()}
        onRemoveTag={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Countries" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Remove United States" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear selection" })).not.toBeInTheDocument()
  })
})
