// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DocumentTypesTab } from "./document-types-tab"

const mockUseQuery = vi.fn()

vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-sequences", () => ({
  useMasterDataDocumentTypesQuery: (params: unknown) => mockUseQuery(params),
}))

beforeEach(() => {
  mockUseQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: [{ code: "INV", name: "Invoice", moduleName: "Sales", description: "Sales invoice" }],
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("DocumentTypesTab", () => {
  it("renders registered document types and passes search keyword", async () => {
    const user = userEvent.setup()
    render(<DocumentTypesTab />)

    expect(screen.getAllByText("INV").length).toBeGreaterThan(0)
    await user.type(screen.getByPlaceholderText("Search registered document types…"), "P")
    expect(mockUseQuery).toHaveBeenLastCalledWith({ keyword: "P" })
  })

  it("shows error state and retries", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUseQuery.mockReturnValue({ isLoading: false, isError: true, data: [], refetch })

    render(<DocumentTypesTab />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
