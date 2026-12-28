// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SequenceRuleFields, getInitialRuleState, isValidRuleForm } from "./sequence-rule-fields"

vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ title, disabled }: { title: string; disabled?: boolean }) => (
    <button type="button" disabled={disabled}>
      {title}
    </button>
  ),
  MasterDataEnumSelect: ({ title }: { title: string }) => <button type="button">{title}</button>,
}))

afterEach(() => {
  cleanup()
})

describe("sequence-rule-fields", () => {
  it("validates create vs edit states properly", () => {
    const initial = getInitialRuleState(null)
    expect(isValidRuleForm(initial, false)).toBe(false)

    const validCreate = {
      ...initial,
      code: "INV-1",
      documentTypeCode: "INV",
      name: "Invoice",
      internationalName: "Invoice",
    }
    expect(isValidRuleForm(validCreate, false)).toBe(true)
    expect(isValidRuleForm({ ...validCreate, code: "   " }, false)).toBe(false)
    expect(isValidRuleForm({ ...validCreate, code: "   " }, true)).toBe(true)
  })

  it("disables code and document type selector when editing", () => {
    render(<SequenceRuleFields form={getInitialRuleState(null)} isEditing patch={vi.fn()} />)

    expect(screen.getByLabelText("Rule Code *")).toBeDisabled()
    expect(screen.getByRole("button", { name: "Select Document Type" })).toBeDisabled()
  })
})
