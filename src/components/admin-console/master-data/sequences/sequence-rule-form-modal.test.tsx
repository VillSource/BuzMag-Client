// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SequenceRuleFormModal } from "./sequence-rule-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-sequences", () => ({
  useNumberSequenceMutations: () => ({
    create: { isPending: false, mutate: mockCreate },
    update: { isPending: false, mutate: mockUpdate },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({
    title,
    onChange,
  }: {
    title: string
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("INV")}>
      {title}
    </button>
  ),
  MasterDataEnumSelect: ({
    title,
    onChange,
  }: {
    title: string
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("YEARLY")}>
      {title}
    </button>
  ),
}))

beforeEach(() => {
  mockCreate.mockReset()
  mockUpdate.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("SequenceRuleFormModal", () => {
  it("blocks incomplete submit and creates valid sequence rule", async () => {
    const user = userEvent.setup()
    render(<SequenceRuleFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Create Rule" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText("Rule Code *"), "INV-2026")
    await user.click(screen.getByRole("button", { name: "Select Document Type" }))
    await user.type(screen.getByLabelText("Name *"), "Invoice Rule")
    await user.type(screen.getByLabelText("International Name *"), "Invoice Rule")
    await user.click(screen.getByRole("button", { name: "Create Rule" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          code: "INV-2026",
          documentTypeCode: "INV",
          name: "Invoice Rule",
          isActive: true,
        }),
      }),
      expect.any(Object)
    )
  })
})
