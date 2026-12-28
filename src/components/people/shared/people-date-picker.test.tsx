// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

describe("PeopleDatePicker", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders placeholder when value is empty or whitespace-only", () => {
    const { rerender } = render(
      <PeopleDatePicker
        value=""
        onChange={vi.fn()}
        placeholder="Select hire date"
        ariaLabel="Hire date"
      />
    )
    expect(screen.getByRole("button", { name: "Hire date" })).toHaveTextContent("Select hire date")
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()

    rerender(
      <PeopleDatePicker
        value="   "
        onChange={vi.fn()}
        placeholder="Select hire date"
        ariaLabel="Hire date"
      />
    )
    expect(screen.getByRole("button", { name: "Hire date" })).toHaveTextContent("Select hire date")
  })

  it("falls back to placeholder on invalid date strings instead of crashing", () => {
    render(
      <PeopleDatePicker
        value="2026-13-45"
        onChange={vi.fn()}
        placeholder="Pick a date"
        ariaLabel="Effective date"
      />
    )
    expect(screen.getByRole("button", { name: "Effective date" })).toHaveTextContent("Pick a date")
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()
  })

  it("formats a valid ISO date prefix and clears via the Clear button", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <PeopleDatePicker
        id="start-date"
        value="2026-05-14T12:30:00Z"
        onChange={onChange}
        ariaLabel="Start date"
      />
    )

    expect(screen.getByRole("button", { name: "Start date" })).toHaveTextContent("May 14, 2026")

    await user.click(screen.getByRole("button", { name: "Clear date" }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("")
  })

  it("hides Clear button when clearable is false or disabled is true", () => {
    const { rerender } = render(
      <PeopleDatePicker
        value="2026-05-14"
        onChange={vi.fn()}
        clearable={false}
        ariaLabel="Start date"
      />
    )
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()

    rerender(
      <PeopleDatePicker value="2026-05-14" onChange={vi.fn()} disabled ariaLabel="Start date" />
    )
    expect(screen.getByRole("button", { name: "Start date" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()
  })

  it("opens a Drawer with calendar title on mobile viewports", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()

    render(
      <PeopleDatePicker
        value="2026-05-14"
        onChange={vi.fn()}
        ariaLabel="Birth date"
        placeholder="Pick birth date"
      />
    )

    await user.click(screen.getByRole("button", { name: "Birth date" }))
    expect(screen.getByText("Birth date")).toBeInTheDocument()
    expect(screen.getByRole("grid")).toBeInTheDocument()
  })

  it("opens a desktop popover calendar and updates value when a day is clicked", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<PeopleDatePicker value="2026-05-14" onChange={onChange} ariaLabel="Effective date" />)

    await user.click(screen.getByRole("button", { name: "Effective date" }))
    const dayButton = screen.getByRole("button", { name: /May 15/i })
    await user.click(dayButton)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("2026-05-15")
  })
})
