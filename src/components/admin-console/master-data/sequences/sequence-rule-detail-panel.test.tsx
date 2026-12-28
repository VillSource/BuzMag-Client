// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import { SequenceRuleDetailPanel } from "./sequence-rule-detail-panel"

const mockPreviewMutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-sequences", () => ({
  useNumberSequenceCountersQuery: () => ({ isLoading: false, data: [] }),
  useNumberSequenceMutations: () => ({
    preview: { isPending: false, mutate: mockPreviewMutate },
    seedCounter: { isPending: false, mutate: vi.fn() },
  }),
}))

beforeEach(() => {
  mockPreviewMutate.mockReset()
})

afterEach(() => {
  cleanup()
})

const rule: NumberSequenceRuleDto = {
  code: "INV-STD",
  name: "Standard Invoice",
  internationalName: "Standard Invoice Rule",
  documentTypeCode: "INV",
  formatTemplate: "{PREFIX}{YYYY}-{SEQ}",
  resetPolicy: "YEARLY",
  overflowPolicy: "EXPAND",
  prefix: "INV-",
  suffix: null,
  scopeCode: null,
  startNumber: 1,
  paddingLength: 4,
  paddingChar: "0",
  timeZoneId: "Asia/Bangkok",
  isDefaultForDocumentType: true,
  isActive: true,
  isSystemSeeded: true,
}

describe("SequenceRuleDetailPanel", () => {
  it("runs dry-run preview and opens seed counter modal", async () => {
    const user = userEvent.setup()
    mockPreviewMutate.mockImplementation(
      (_arg: unknown, opts?: { onSuccess?: (data: unknown) => void }) => {
        opts?.onSuccess?.({
          formattedSample: "INV-2026-0001",
          scopeBucketKey: "GLOBAL",
          periodBucketKey: "2026",
          localReferenceDate: "2026-01-01",
        })
      }
    )

    render(
      <SequenceRuleDetailPanel
        rule={rule}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onToggleActive={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Preview" }))
    expect(screen.getByText("INV-2026-0001")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Seed Counter" }))
    expect(screen.getByRole("heading", { name: "Seed Sequence Counter" })).toBeInTheDocument()
  })
})
