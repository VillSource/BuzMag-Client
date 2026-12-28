// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RegionsTab } from "./regions-tab"

const mockUseRegionsQuery = vi.fn()
const mockDeactivate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-geography", () => ({
  useRegionsQuery: (params: unknown) => mockUseRegionsQuery(params),
  useRegionMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: mockDeactivate },
    remove: { isPending: false, mutate: vi.fn() },
  }),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
  MasterDataEnumSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))

const region = {
  code: "TH-10",
  countryAlpha2Code: "TH",
  name: "Bangkok",
  internationalName: "Bangkok",
  regionType: "PROVINCE",
  parentRegionCode: null,
  postalCodePrefix: "10",
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

beforeEach(() => {
  mockDeactivate.mockReset()
  mockUseRegionsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [region],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("RegionsTab", () => {
  it("renders regions, opens create modal, and triggers deactivate from detail panel", async () => {
    const user = userEvent.setup()
    render(<RegionsTab />)

    await user.click(screen.getByRole("button", { name: "Add Region" }))
    expect(screen.getByRole("heading", { name: "Create Region" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("TH-10")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(mockDeactivate).toHaveBeenCalledWith({ path: { code: "TH-10" } }, expect.any(Object))
  })
})
