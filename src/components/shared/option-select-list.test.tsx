// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OptionSelectList } from "./option-select-list"

class MockIntersectionObserver {
  public observe = vi.fn()
  public unobserve = vi.fn()
  public disconnect = vi.fn()
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver)
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const OPTIONS: UnifiedOptionItemDto[] = [
  { value: "alpha", label: "Alpha", description: "First option" },
  { value: "beta", label: "Beta", disable: true },
  { value: "gamma", label: "Gamma" },
]

describe("OptionSelectList", () => {
  it("shows loading state when isLoading and options are empty", () => {
    render(
      <OptionSelectList
        options={[]}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        isLoading
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("Loading options…")).toBeInTheDocument()
  })

  it("shows error state with Retry button when isError and onRetry provided", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        isError
        onRetry={onRetry}
        onSelect={vi.fn()}
      />
    )

    expect(screen.getByText("Failed to load options.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("hides Retry button when isError without onRetry", () => {
    render(
      <OptionSelectList
        options={[]}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        isError
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("Failed to load options.")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument()
  })

  it("shows default and custom empty messages when no options exist", () => {
    const { rerender } = render(
      <OptionSelectList
        options={[]}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("No matching options found.")).toBeInTheDocument()

    rerender(
      <OptionSelectList
        options={[]}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        emptyMessage="Nothing here"
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("Nothing here")).toBeInTheDocument()
  })

  it("renders options with description, prefix, and handles selection", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set(["alpha"])}
        searchValue=""
        onSearchChange={vi.fn()}
        onSelect={onSelect}
        renderOptionPrefix={(item) => <span>[{item.value}]</span>}
        totalCount={10}
      />
    )

    expect(screen.getByText("First option")).toBeInTheDocument()
    expect(screen.getByText("[alpha]")).toBeInTheDocument()
    expect(screen.getByText("Showing 3 of 10")).toBeInTheDocument()

    const betaButton = screen.getByRole("button", { name: /Beta/ })
    expect(betaButton).toBeDisabled()

    await user.click(screen.getByRole("button", { name: /Gamma/ }))
    expect(onSelect).toHaveBeenCalledWith(OPTIONS[2])
  })

  it("updates and clears search value when not spinning", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()
    const { rerender } = render(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set()}
        searchValue="alp"
        onSearchChange={onSearchChange}
        searchPlaceholder="Find item..."
        onSelect={vi.fn()}
      />
    )

    const input = screen.getByPlaceholderText("Find item...")
    expect(input).toHaveValue("alp")

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onSearchChange).toHaveBeenCalledWith("")

    rerender(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set()}
        searchValue="alp"
        onSearchChange={onSearchChange}
        isFetching
        onSelect={vi.fn()}
      />
    )
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
  })

  it("renders Load more button and handles loading more state", async () => {
    const user = userEvent.setup()
    const onLoadMore = vi.fn()
    const { rerender } = render(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        hasMore
        onLoadMore={onLoadMore}
        onSelect={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Load more" }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)

    rerender(
      <OptionSelectList
        options={OPTIONS}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        hasMore
        isLoadingMore
        onLoadMore={onLoadMore}
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: /Loading more/ })).toBeDisabled()
  })

  it("hides footer when totalCount is provided but options list is empty", () => {
    render(
      <OptionSelectList
        options={[]}
        selectedValues={new Set()}
        searchValue=""
        onSearchChange={vi.fn()}
        totalCount={0}
        onSelect={vi.fn()}
      />
    )
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument()
  })
})
