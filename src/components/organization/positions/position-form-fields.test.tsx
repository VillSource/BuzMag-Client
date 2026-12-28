// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PositionFormFields,
  type PositionFormState,
} from "@/components/organization/positions/position-form-fields"

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [{ value: "le-1", label: "Acme" }] }),
  useOrgUnitOptions: () => ({ options: [{ value: "u-1", label: "Eng" }] }),
  useOrgJobOptions: () => ({ options: [{ value: "j-1", label: "SWE" }] }),
  useOrgJobGradeOptions: () => ({ options: [{ value: "g-1", label: "G5" }] }),
  useOrgPositionLookupOptions: () => ({
    options: [
      { value: "self", label: "Self Seat" },
      { value: "boss", label: "Boss Seat" },
    ],
  }),
  useOrgCostCenterOptions: () => ({ options: [] }),
}))

const baseForm: PositionFormState = {
  legalEntityRefId: "le-1",
  orgUnitRefId: "u-1",
  jobRefId: "j-1",
  jobGradeRefId: "g-1",
  code: "",
  title: "",
  intlTitle: "",
  costCenterRefId: "",
  reportsToRefId: "",
  dottedLineRefId: "",
  headcount: "1",
  approvalLimit: "",
  approvalCurrency: "",
  isLeadership: false,
  validFrom: "",
  validTo: "",
  description: "",
}

describe("PositionFormFields", () => {
  afterEach(cleanup)

  it("toggles leadership checkbox and updates text fields", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <PositionFormFields
        form={baseForm}
        isEdit={false}
        excludeSelfRefId="self"
        onChange={onChange}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. POS-ENG-01"), "P")
    expect(onChange).toHaveBeenCalledWith("code", "P")

    await user.click(screen.getByRole("checkbox", { name: /Leadership/i }))
    expect(onChange).toHaveBeenCalledWith("isLeadership", true)
  })
})
