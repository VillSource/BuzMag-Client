// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  DelegationTypesPanel,
  DocumentTypesPanel,
  FunctionTypesPanel,
  JobLevelCategoriesPanel,
} from "@/components/organization/configurations/reference-types-panels"

const mockFunctions = vi.fn()
const mockCategories = vi.fn()
const mockDocuments = vi.fn()
const mockDelegations = vi.fn()

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: <T,>(v: T) => v,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgCostCenterFunctionTypes: (...args: unknown[]) => mockFunctions(...args),
  useOrgJobLevelCategories: (...args: unknown[]) => mockCategories(...args),
  useOrgDocumentTypes: (...args: unknown[]) => mockDocuments(...args),
  useOrgDelegationTypes: (...args: unknown[]) => mockDelegations(...args),
}))

describe("reference-types-panels", () => {
  beforeEach(() => {
    mockFunctions.mockReturnValue({
      items: [
        {
          key: "RND",
          displayName: "Research & Dev",
          financialStatementLine: "OpEx",
          isDirectOperatingCost: false,
          requiresPeriodEndAllocation: true,
        },
        {
          key: "PROD",
          displayName: "Production",
          financialStatementLine: "COGS",
          isDirectOperatingCost: true,
          requiresPeriodEndAllocation: false,
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mockCategories.mockReturnValue({
      items: [{ key: "IC", displayName: "Individual Contributor", sortOrder: 1 }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mockDocuments.mockReturnValue({
      items: [
        { code: "PO", name: "Purchase Order", moduleName: "Procurement", description: "Buying" },
        { code: "INV", name: "Invoice", moduleName: "Finance", description: "" },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mockDelegations.mockReturnValue({
      items: [{ key: "APPROVAL", displayName: "Approval", requiresDocScope: true }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
  })
  afterEach(cleanup)

  it("filters FunctionTypesPanel and handles empty match state", async () => {
    const user = userEvent.setup()
    render(<FunctionTypesPanel />)

    expect(screen.getAllByText("Research & Dev").length).toBeGreaterThan(0)
    expect(screen.getByText("2 entries")).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText("Filter accounting function types..."), "cogs")
    expect(screen.getAllByText("Production").length).toBeGreaterThan(0)
    expect(screen.queryByText("Research & Dev")).not.toBeInTheDocument()

    await user.clear(screen.getByPlaceholderText("Filter accounting function types..."))
    await user.type(screen.getByPlaceholderText("Filter accounting function types..."), "zzz-none")
    expect(screen.getByText("No accounting function types found")).toBeInTheDocument()
  })

  it("shows loading and error retry state in FunctionTypesPanel", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockFunctions.mockReturnValueOnce({ items: [], isLoading: true, isError: false, refetch })
    const { rerender } = render(<FunctionTypesPanel />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    mockFunctions.mockReturnValueOnce({ items: [], isLoading: false, isError: true, refetch })
    rerender(<FunctionTypesPanel />)
    expect(screen.getByText("Could not load reference types")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("filters JobLevelCategoriesPanel and DelegationTypesPanel", async () => {
    const user = userEvent.setup()
    render(
      <>
        <JobLevelCategoriesPanel />
        <DelegationTypesPanel />
      </>
    )

    expect(screen.getAllByText("Individual Contributor").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Approval").length).toBeGreaterThan(0)

    await user.type(screen.getByPlaceholderText("Filter job level categories..."), "missing")
    expect(screen.getByText("No job level categories found")).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText("Filter delegation types..."), "missing")
    expect(screen.getByText("No delegation types found")).toBeInTheDocument()
  })

  it("allows searching and selecting module filter in DocumentTypesPanel", async () => {
    const user = userEvent.setup()
    render(<DocumentTypesPanel />)

    await user.click(screen.getByRole("combobox", { name: "Module filter" }))
    await user.click(await screen.findByRole("option", { name: "Finance" }))

    expect(mockDocuments).toHaveBeenCalledWith(expect.objectContaining({ module: "Finance" }), true)
  })
})
