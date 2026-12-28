// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  LegalEntityFormFields,
  type LegalEntityFormState,
} from "@/components/organization/legal-entities/legal-entity-form-fields"

const baseForm: LegalEntityFormState = {
  code: "",
  countryCode: "TH",
  legalName: "",
  intlName: "",
  taxId: "",
  baseCurrency: "THB",
  regNumber: "",
  fiscalYearStartMonth: "1",
  timeZoneId: "Asia/Bangkok",
  tradeName: "",
  hoBranchCode: "00000",
  hoName: "",
  hoIntlName: "",
  hoRawAddress: "",
}

describe("LegalEntityFormFields", () => {
  afterEach(cleanup)

  it("renders HQ section only in create mode and forwards field edits", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    const { rerender } = render(
      <LegalEntityFormFields form={baseForm} isEdit={false} onChange={onChange} />
    )

    expect(screen.getByText(/Optional Head Office/)).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText("e.g. ACME-TH"), "A")
    expect(onChange).toHaveBeenCalledWith("code", "A")

    rerender(<LegalEntityFormFields form={baseForm} isEdit onChange={onChange} />)
    expect(screen.queryByText(/Optional Head Office/)).not.toBeInTheDocument()
    expect(screen.getByPlaceholderText("e.g. TH")).toBeDisabled()
  })
})
