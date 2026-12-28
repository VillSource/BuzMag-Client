// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  OrgUnitFormFields,
  type OrgUnitFormState,
} from "@/components/organization/units/org-unit-form-fields"

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
  useOrgUnitTypeOptions: () => ({ options: [{ value: "ut-1", label: "Division" }] }),
  useOrgUnitOptions: () => ({ options: [] }),
  useOrgCostCenterOptions: () => ({ options: [] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
}))

const form: OrgUnitFormState = {
  code: "",
  name: "",
  intlName: "",
  typeRefId: "",
  legalEntityRefId: "",
  parentRefId: "",
  costCenterRefId: "",
  managerRefId: "",
  allowExternalManager: false,
  description: "",
}

describe("OrgUnitFormFields", () => {
  afterEach(cleanup)

  it("shows create-only fields on create and hides them on edit", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <OrgUnitFormFields form={form} isEdit={false} onChange={onChange} />
    )

    expect(screen.getByText("Parent unit")).toBeInTheDocument()
    await user.click(screen.getByRole("checkbox", { name: /Allow manager position/i }))
    expect(onChange).toHaveBeenCalledWith("allowExternalManager", true)

    rerender(<OrgUnitFormFields form={form} isEdit onChange={onChange} />)
    expect(screen.queryByText("Parent unit")).not.toBeInTheDocument()
  })
})
