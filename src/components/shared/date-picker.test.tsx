// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { format } from "date-fns"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DatePicker } from "./date-picker"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

describe("DatePicker", () => {
  it("renders placeholder and hides clear button when value is empty", () => {
    render(<DatePicker value="" onChange={vi.fn()} placeholder="Start date" />)

    expect(screen.getByRole("button", { name: "Start date" })).toHaveTextContent("Start date")
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()
  })

  it("treats whitespace and invalid ISO strings as empty", () => {
    const { rerender } = render(<DatePicker value="   " onChange={vi.fn()} ariaLabel="Due date" />)
    expect(screen.getByRole("button", { name: "Due date" })).toHaveTextContent("Pick a date")
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()

    rerender(<DatePicker value="not-a-date" onChange={vi.fn()} ariaLabel="Due date" />)
    expect(screen.getByRole("button", { name: "Due date" })).toHaveTextContent("Pick a date")

    rerender(<DatePicker value="2026-13-45" onChange={vi.fn()} ariaLabel="Due date" />)
    expect(screen.getByRole("button", { name: "Due date" })).toHaveTextContent("Pick a date")
  })

  it("formats a valid ISO date and slices timestamp suffixes", () => {
    const { rerender } = render(
      <DatePicker value="2026-05-15" onChange={vi.fn()} ariaLabel="Due" />
    )
    expect(screen.getByRole("button", { name: "Due" })).toHaveTextContent("May 15, 2026")
    expect(screen.getByRole("button", { name: "Clear date" })).toBeInTheDocument()

    rerender(<DatePicker value="2026-11-03T18:30:00Z" onChange={vi.fn()} ariaLabel="Due" />)
    expect(screen.getByRole("button", { name: "Due" })).toHaveTextContent("Nov 3, 2026")
  })

  it("clears the date using the external clear button", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2026-05-15" onChange={onChange} ariaLabel="Due" />)

    await user.click(screen.getByRole("button", { name: "Clear date" }))
    expect(onChange).toHaveBeenCalledWith("")
  })

  it("hides clear buttons when clearable is false or disabled is true", () => {
    const { rerender } = render(
      <DatePicker value="2026-05-15" onChange={vi.fn()} clearable={false} ariaLabel="Due" />
    )
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()

    rerender(<DatePicker value="2026-05-15" onChange={vi.fn()} disabled ariaLabel="Due" />)
    expect(screen.getByRole("button", { name: "Due" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument()
  })

  it("opens desktop popover, selects Today, and closes", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="" onChange={onChange} ariaLabel="Event date" />)

    await user.click(screen.getByRole("button", { name: "Event date" }))
    const todayBtn = await screen.findByRole("button", { name: "Today" })
    await user.click(todayBtn)

    expect(onChange).toHaveBeenCalledWith(format(new Date(), "yyyy-MM-dd"))
    expect(screen.queryByRole("button", { name: "Today" })).not.toBeInTheDocument()
  })

  it("clears via the panel Clear button when a date is selected", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2026-05-15" onChange={onChange} ariaLabel="Event date" />)

    await user.click(screen.getByRole("button", { name: "Event date" }))
    await user.click(await screen.findByRole("button", { name: "Clear" }))

    expect(onChange).toHaveBeenCalledWith("")
  })

  it("opens mobile drawer with title and hides panel Clear when clearable is false", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <DatePicker
        value="2026-05-15"
        onChange={onChange}
        ariaLabel="Birth date"
        clearable={false}
        defaultMonthYear={2020}
      />
    )

    await user.click(screen.getByRole("button", { name: "Birth date" }))
    expect(await screen.findByRole("heading", { name: "Birth date" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Today" }))
    expect(onChange).toHaveBeenCalledWith(format(new Date(), "yyyy-MM-dd"))
  })
})
