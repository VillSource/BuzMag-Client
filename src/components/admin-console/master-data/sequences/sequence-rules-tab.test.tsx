// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SequenceRulesTab } from "./sequence-rules-tab"

const mockUseQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-sequences", () => ({
  useNumberSequenceRulesQuery: (params: unknown) => mockUseQuery(params),
  useNumberSequenceCountersQuery: () => ({ isLoading: false, data: [] }),
  useNumberSequenceMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: vi.fn() },
    remove: { isPending: false, mutate: vi.fn() },
    preview: { isPending: false, mutate: vi.fn() },
    seedCounter: { isPending: false, mutate: vi.fn() },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
  MasterDataEnumSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))

beforeEach(() => {
  mockUseQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [
      {
        code: "INV-STD",
        name: "Standard Invoice",
        internationalName: "Standard Invoice",
        documentTypeCode: "INV",
        formatTemplate: "{PREFIX}{SEQ}",
        resetPolicy: "YEARLY",
        overflowPolicy: "EXPAND",
        prefix: "INV-",
        suffix: null,
        scopeCode: null,
        startNumber: 1,
        paddingLength: 4,
        paddingChar: "0",
        timeZoneId: "UTC",
        isDefaultForDocumentType: true,
        isActive: true,
        isSystemSeeded: true,
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("SequenceRulesTab", () => {
  it("opens create rule modal and detail panel", async () => {
    const user = userEvent.setup()
    render(<SequenceRulesTab />)

    await user.click(screen.getByRole("button", { name: "Add Rule" }))
    expect(screen.getByRole("heading", { name: "Create Sequence Rule" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("INV-STD")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})
