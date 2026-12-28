// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OptionSelect } from "./option-select"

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

const OPTIONS: UnifiedOptionItemDto[] = [
  { value: "us", label: "United States", description: "North America" },
  { value: "fr", label: "France", description: "Europe" },
  { value: "jp", label: "Japan", description: "Asia" },
]

describe("OptionSelect", () => {
  it("opens desktop popover, filters locally by label/value/description, selects and closes", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <OptionSelect
        value={null}
        onChange={onChange}
        options={OPTIONS}
        title="Country"
        placeholder="Choose country"
        onOpenChange={onOpenChange}
      />
    )

    await user.click(screen.getByRole("button", { name: "Country" }))
    expect(onOpenChange).toHaveBeenCalledWith(true)

    const search = await screen.findByPlaceholderText("Search options…")
    await user.type(search, "  asia ")
    expect(screen.getByRole("button", { name: /Japan/ })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /France/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Japan/ }))
    expect(onChange).toHaveBeenCalledWith("jp", OPTIONS[2])
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it("clears single selection to null and preserves selectedLabels fallback", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <OptionSelect
        value="uk"
        onChange={onChange}
        options={OPTIONS}
        selectedLabels={{ uk: "United Kingdom" }}
        title="Country"
      />
    )

    expect(screen.getByText("United Kingdom")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Clear selection" }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it("supports multi-select toggle, tag removal, maxVisibleTags, and clear", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    const { rerender } = render(
      <OptionSelect
        multiple
        value={["us", "fr"]}
        onChange={onChange}
        options={OPTIONS}
        title="Countries"
        maxVisibleTags={1}
      />
    )

    expect(screen.getByText("United States")).toBeInTheDocument()
    expect(screen.getByText("+1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove United States" }))
    expect(onChange).toHaveBeenCalledWith(["fr"], [OPTIONS[1]])

    await user.click(screen.getByRole("button", { name: "Clear selection" }))
    expect(onChange).toHaveBeenCalledWith([], [])

    rerender(
      <OptionSelect
        multiple
        value={["us"]}
        onChange={onChange}
        options={OPTIONS}
        title="Countries"
      />
    )

    await user.click(screen.getByRole("button", { name: "Countries" }))
    await user.click(await screen.findByRole("button", { name: /Japan/ }))
    expect(onChange).toHaveBeenCalledWith(["us", "jp"], [OPTIONS[0], OPTIONS[2]])
    // Drawer/popover stays open in multi-select mode
    expect(screen.getByRole("button", { name: /France/ })).toBeInTheDocument()
  })

  it("skips local filtering when filterLocally is false and forwards controlled search", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()

    render(
      <OptionSelect
        value={null}
        onChange={vi.fn()}
        options={OPTIONS}
        title="Country"
        searchValue="zzz"
        onSearchChange={onSearchChange}
        filterLocally={false}
      />
    )

    await user.click(screen.getByRole("button", { name: "Country" }))
    expect(await screen.findByRole("button", { name: /United States/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /France/ })).toBeInTheDocument()

    const search = screen.getByPlaceholderText("Search options…")
    await user.type(search, "a")
    expect(onSearchChange).toHaveBeenCalledWith("zzza")
  })

  it("opens mobile drawer with title and selects option", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <OptionSelect value={null} onChange={onChange} options={OPTIONS} title="Select Country" />
    )

    await user.click(screen.getByRole("button", { name: "Select Country" }))
    expect(await screen.findByRole("heading", { name: "Select Country" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /France/ }))
    expect(onChange).toHaveBeenCalledWith("fr", OPTIONS[1])
  })
})
