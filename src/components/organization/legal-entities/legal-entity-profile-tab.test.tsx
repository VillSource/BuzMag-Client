// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import { LegalEntityProfileTab } from "@/components/organization/legal-entities/legal-entity-profile-tab"

const entity: LegalEntityDetailResponse = {
  refId: "le-1",
  code: "ACME",
  countryCode: "TH",
  legalName: "Acme Corp",
  intlName: "Acme",
  taxId: "123",
  baseCurrency: "THB",
  fiscalYearStartMonth: 1,
  profile: {
    tradeName: "Acme",
    logoUrl: "",
    website: "https://acme.example",
    email: "info@acme.example",
    phone: "02-123-4567",
  },
  branches: [],
}

describe("LegalEntityProfileTab", () => {
  afterEach(cleanup)

  it("submits trimmed profile updates and normalizes empty strings to null", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(<LegalEntityProfileTab entity={entity} isSaving={false} onSave={onSave} />)

    const tradeInput = screen.getByPlaceholderText("Public brand or DBA name")
    await user.clear(tradeInput)
    await user.type(tradeInput, "  Acme Global  ")
    await user.click(screen.getByRole("button", { name: "Save profile" }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("le-1", {
        tradeName: "Acme Global",
        logoUrl: null,
        website: "https://acme.example",
        email: "info@acme.example",
        phone: "02-123-4567",
      })
    })
  })

  it("disables save button while saving", () => {
    render(<LegalEntityProfileTab entity={entity} isSaving onSave={vi.fn()} />)
    expect(screen.getByRole("button", { name: /Save profile/i })).toBeDisabled()
  })
})
