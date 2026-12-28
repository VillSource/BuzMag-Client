// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerTransferPrimaryModal } from "@/components/people/workers/worker-transfer-primary-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgPositionLookupOptions: () => ({
    options: [
      { value: "pos-2", label: "Staff Engineer", description: null, disable: false, metadata: {} },
    ],
  }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

vi.mock("@/components/organization/shared/org-lookup-select", () => ({
  OrgLookupSelect: ({
    value,
    onValueChange,
    options,
    placeholder,
  }: {
    value: string
    onValueChange: (v: string) => void
    options: Array<{ value: string; label: string }>
    placeholder?: string
  }) => (
    <select aria-label={placeholder} value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">None</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

describe("WorkerTransferPrimaryModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("requires a target position and submits transfer with promotion flag", async () => {
    const user = userEvent.setup()
    const onTransfer = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerTransferPrimaryModal
        open
        workRelationshipRefId="wr-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onTransfer={onTransfer}
      />
    )

    const submitBtn = screen.getByRole("button", { name: "Transfer primary seat" })
    expect(submitBtn).toBeDisabled()

    await user.selectOptions(screen.getByLabelText("Select target position..."), "pos-2")
    await user.click(screen.getByRole("checkbox", { name: "Record as promotion" }))
    expect(submitBtn).toBeEnabled()

    await user.click(submitBtn)
    expect(onTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        workRelationshipRefId: "wr-1",
        newPositionRefId: "pos-2",
        isPromotion: true,
        ftePercentage: 100,
        reason: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
