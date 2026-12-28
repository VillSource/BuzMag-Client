// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  TaxBranchFields,
  type BranchFormState,
} from "@/components/organization/legal-entities/tax-branch-form-fields"

const emptyBranch: BranchFormState = {
  branchCode: "",
  name: "",
  intlName: "",
  taxSubId: "",
  registeredDate: "",
  rawAddress: "",
  district: "",
  province: "",
  postalCode: "",
  country: "",
}

describe("TaxBranchFields", () => {
  afterEach(cleanup)

  it("allows editing branch code on create and disables it on edit", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <TaxBranchFields form={emptyBranch} isEdit={false} onChange={onChange} />
    )

    const codeInput = screen.getByPlaceholderText("e.g. 00001")
    expect(codeInput).toBeEnabled()
    await user.type(codeInput, "1")
    expect(onChange).toHaveBeenCalledWith("branchCode", "1")

    rerender(<TaxBranchFields form={emptyBranch} isEdit onChange={onChange} />)
    expect(screen.getByPlaceholderText("e.g. 00001")).toBeDisabled()
  })
})
