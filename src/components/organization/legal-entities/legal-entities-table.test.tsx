// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { LegalEntitySummaryResponse } from "@/api/generated/types/LegalEntitySummaryResponse"
import { LegalEntitiesTable } from "@/components/organization/legal-entities/legal-entities-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const entities: LegalEntitySummaryResponse[] = [
  {
    refId: "le-1",
    code: "ACME-TH",
    countryCode: "TH",
    legalName: "Acme Thailand Co., Ltd.",
    intlName: "Acme Thailand",
    tradeName: "Acme",
    taxId: "0105551234567",
    baseCurrency: "THB",
    activeBranchCount: 3,
  },
]

describe("LegalEntitiesTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop table and triggers inspect on row click", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    render(
      <LegalEntitiesTable
        entities={entities}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText("ACME-TH")).toBeInTheDocument()
    expect(screen.getByText("0105551234567")).toBeInTheDocument()
    await user.click(screen.getByText("Acme Thailand Co., Ltd."))
    expect(onInspect).toHaveBeenCalledWith(entities[0])
  })

  it("renders mobile list cards when useIsMobile is true", async () => {
    const user = userEvent.setup()
    mockUseIsMobile.mockReturnValue(true)
    const onInspect = vi.fn()
    render(
      <LegalEntitiesTable
        entities={entities}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText(/3 active branches/)).toBeInTheDocument()
    await user.click(screen.getByText("Acme Thailand Co., Ltd."))
    expect(onInspect).toHaveBeenCalledWith(entities[0])
  })
})
