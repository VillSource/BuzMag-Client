// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PositionDetailResponse } from "@/api/generated/types/PositionDetailResponse"
import { PositionFormModal } from "@/components/organization/positions/position-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [{ value: "le-1", label: "Acme" }] }),
  useOrgUnitOptions: () => ({ options: [{ value: "u-1", label: "Eng" }] }),
  useOrgJobOptions: () => ({ options: [{ value: "j-1", label: "SWE" }] }),
  useOrgJobGradeOptions: () => ({ options: [{ value: "g-1", label: "G5" }] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
  useOrgCostCenterOptions: () => ({ options: [] }),
}))

const existingPos: PositionDetailResponse = {
  refId: "pos-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme",
  orgUnitRefId: "u-1",
  code: "POS-01",
  title: "Lead Engineer",
  intlTitle: "Lead Eng",
  job: { refId: "j-1", code: "LEAD", name: "Lead" },
  jobGrade: { refId: "g-1", code: "G6", name: "Grade 6", rankOrder: 6 },
  costCenter: null,
  reportsTo: null,
  dottedLine: null,
  headcount: 2,
  approvalLimit: 10000,
  approvalCurrency: "THB",
  isLeadership: true,
  isActive: true,
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  directReports: [],
}

describe("PositionFormModal", () => {
  afterEach(cleanup)

  it("blocks submit when required fields are empty on create", () => {
    render(
      <PositionFormModal
        open
        item={null}
        defaultLegalEntityRefId="le-1"
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Create position" })).toBeDisabled()
  })

  it("submits trimmed update payload when editing", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <PositionFormModal
        open
        item={existingPos}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        "pos-1",
        expect.objectContaining({
          code: "POS-01",
          title: "Lead Engineer",
          jobGradeRefId: "g-1",
          headcount: 2,
          approvalLimit: 10000,
        })
      )
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("prevents submitting an inverted validity window (validFrom > validTo)", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)

    render(
      <PositionFormModal
        open
        item={{
          ...existingPos,
          validFrom: "2029-01-01",
          validTo: "2025-01-01",
        }}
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
