// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import { SequenceRulesMobileList, SequenceRulesTable } from "./sequence-rules-views"

afterEach(() => {
  cleanup()
})

const rule: NumberSequenceRuleDto = {
  code: "PO-1",
  name: "Purchase Order",
  internationalName: "Purchase Order",
  documentTypeCode: "PO",
  formatTemplate: "PO-{YYYY}-{SEQ}",
  resetPolicy: "MONTHLY",
  overflowPolicy: "EXPAND",
  prefix: "PO-",
  suffix: null,
  scopeCode: null,
  startNumber: 1,
  paddingLength: 5,
  paddingChar: "0",
  timeZoneId: "UTC",
  isDefaultForDocumentType: true,
  isActive: true,
  isSystemSeeded: false,
}

describe("sequence-rules-views", () => {
  it("renders table and mobile list and invokes onSelect", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<SequenceRulesTable items={[rule]} onSelect={onSelect} />)
    await user.click(screen.getByText("PO-1"))
    expect(onSelect).toHaveBeenCalledWith(rule)

    cleanup()
    render(<SequenceRulesMobileList items={[rule]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /PO-1/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)
  })
})
