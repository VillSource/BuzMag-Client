// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { HolidayCalendarsWorkspace } from "./holiday-calendars-workspace"

const mockList = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-holiday-calendars", () => ({
  useHolidayCalendarsList: (params: unknown) => mockList(params),
  useHolidayEntriesByYear: () => ({ data: [], isLoading: false }),
  useHolidayCalendarMutations: () => ({
    create: { isPending: false, mutateAsync: vi.fn() },
    update: { isPending: false, mutateAsync: vi.fn() },
    activate: { isPending: false, mutateAsync: vi.fn() },
    deactivate: { isPending: false, mutateAsync: vi.fn() },
    remove: { isPending: false, mutateAsync: vi.fn() },
    upsertEntry: { isPending: false, mutateAsync: vi.fn() },
    removeEntry: { isPending: false, mutateAsync: vi.fn() },
    cloneYear: { isPending: false, mutateAsync: vi.fn() },
  }),
}))
vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataEnumOptions: () => ({ options: [] }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))
vi.mock("@/components/organization/shared/org-row-actions", () => ({
  OrgRowActions: () => <button type="button" aria-label="Actions" />,
}))

beforeEach(() => {
  mockList.mockReturnValue({
    isLoading: false,
    items: [
      {
        refId: "cal-1",
        code: "TH-STD",
        name: "Thailand Standard",
        internationalName: "Thailand Holidays",
        countryCode: "TH",
        description: null,
        isSystemTemplate: false,
        isActive: true,
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
  })
})

afterEach(() => {
  cleanup()
})

describe("HolidayCalendarsWorkspace", () => {
  it("renders header, directory, and detail pane and opens New Calendar modal", async () => {
    const user = userEvent.setup()
    render(<HolidayCalendarsWorkspace />)

    expect(screen.getByRole("heading", { name: "Holiday Calendars" })).toBeInTheDocument()
    expect(screen.getAllByText("Thailand Standard").length).toBeGreaterThan(0)

    await user.click(screen.getByRole("button", { name: "New Calendar" }))
    expect(screen.getByRole("heading", { name: "New Holiday Calendar" })).toBeInTheDocument()
  })
})
