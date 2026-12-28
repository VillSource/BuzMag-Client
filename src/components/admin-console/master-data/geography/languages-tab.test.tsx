// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LanguagesTab } from "./languages-tab"

const mockUseLanguagesQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-geography", () => ({
  useLanguagesQuery: (params: unknown) => mockUseLanguagesQuery(params),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

const arabic = {
  code: "ar",
  name: "Arabic",
  internationalName: "Arabic",
  nativeName: "العربية",
  part2BCode: "ara",
  part2TCode: "ara",
  isRightToLeft: true,
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

beforeEach(() => {
  mockUseLanguagesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [arabic],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("LanguagesTab", () => {
  it("renders RTL badge and opens detail panel with direction label", async () => {
    const user = userEvent.setup()
    render(<LanguagesTab />)

    expect(screen.getByText("RTL")).toBeInTheDocument()
    await user.click(screen.getAllByText("Arabic")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Right-to-Left (RTL)")).toBeInTheDocument()
    expect(screen.getByText("0")).toBeInTheDocument()
  })
})
