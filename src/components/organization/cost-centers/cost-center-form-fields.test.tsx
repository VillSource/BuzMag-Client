// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  CostCenterFormFields,
  type CostCenterFormState,
} from "@/components/organization/cost-centers/cost-center-form-fields"

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({
    options: [{ value: "le-1", label: "Acme Corp" }],
  }),
  useOrgCostCenterFunctionTypes: () => ({
    items: [
      {
        key: "OPS",
        displayName: "Operations",
        financialStatementLine: "COGS",
        isDirectOperatingCost: true,
        requiresPeriodEndAllocation: false,
      },
    ],
  }),
  useOrgCostCenterOptions: () => ({
    options: [
      { value: "cc-self", label: "Self CC" },
      { value: "cc-parent", label: "Parent CC" },
    ],
  }),
  useOrgUnitOptions: () => ({ options: [{ value: "u-1", label: "Eng Unit" }] }),
  useOrgPositionLookupOptions: () => ({
    options: [{ value: "pos-1", label: "Manager" }],
  }),
}))

const initialForm: CostCenterFormState = {
  legalEntityRefId: "le-1",
  code: "",
  name: "",
  intlName: "",
  functionType: "",
  parentRefId: "",
  orgUnitRefId: "",
  responsibleRefId: "",
  validFrom: "",
  validTo: "",
  description: "",
}

describe("CostCenterFormFields", () => {
  beforeEach(vi.clearAllMocks)
  afterEach(cleanup)

  it("updates text fields and excludes self from parent options", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <CostCenterFormFields
        form={initialForm}
        isEdit={false}
        excludeParentRefId="cc-self"
        onChange={onChange}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. CC-1000"), "C")
    expect(onChange).toHaveBeenCalledWith("code", "C")

    await user.type(screen.getByPlaceholderText("Cost center name"), "N")
    expect(onChange).toHaveBeenCalledWith("name", "N")

    await user.type(screen.getByPlaceholderText("International name"), "I")
    expect(onChange).toHaveBeenCalledWith("intlName", "I")

    const parentComboboxes = screen.getAllByRole("combobox")
    await user.click(parentComboboxes[2])
    expect(await screen.findByRole("option", { name: "Parent CC" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "Self CC" })).not.toBeInTheDocument()
  })

  it("disables legal entity selector when editing", () => {
    render(<CostCenterFormFields form={initialForm} isEdit onChange={vi.fn()} />)

    expect(screen.getAllByRole("combobox")[0]).toBeDisabled()
  })
})
