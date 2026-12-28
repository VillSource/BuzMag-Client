// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import { LegalEntityFormModal } from "@/components/organization/legal-entities/legal-entity-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

const existingEntity: LegalEntityDetailResponse = {
  refId: "le-1",
  code: "ACME",
  countryCode: "TH",
  legalName: "Acme Corp",
  intlName: "Acme Intl",
  taxId: "0105551234567",
  baseCurrency: "THB",
  fiscalYearStartMonth: 1,
  profile: {},
  branches: [],
}

describe("LegalEntityFormModal", () => {
  afterEach(cleanup)

  it("blocks create submit on whitespace-only required fields", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <LegalEntityFormModal
        open
        entity={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. ACME-TH"), "   ")
    await user.type(screen.getByPlaceholderText("Local legal name"), "   ")
    await user.type(screen.getByPlaceholderText("International name"), "   ")

    expect(screen.getByRole("button", { name: "Create entity" })).toBeDisabled()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("submits uppercased currency/country and trimmed fields on edit", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LegalEntityFormModal
        open
        entity={existingEntity}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    const currency = screen.getByPlaceholderText("THB")
    await user.clear(currency)
    await user.type(currency, "usd")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        "le-1",
        expect.objectContaining({ baseCurrency: "USD", code: "ACME" })
      )
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("rejects out-of-range fiscal year start month (13)", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)

    render(
      <LegalEntityFormModal
        open
        entity={{ ...existingEntity, fiscalYearStartMonth: 13 }}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
