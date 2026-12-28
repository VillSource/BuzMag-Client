// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerScheduleCostModal } from "@/components/people/workers/worker-costing-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgCostCenterOptions: () => ({
    options: [
      {
        value: "cc-1",
        label: "CC-01 Engineering",
        description: null,
        disable: false,
        metadata: {},
      },
      { value: "cc-2", label: "CC-02 Product", description: null, disable: false, metadata: {} },
    ],
  }),
}))

vi.mock("@/components/organization/shared/org-lookup-select", () => ({
  OrgLookupSelect: ({
    value,
    onValueChange,
    options,
  }: {
    value: string
    onValueChange: (v: string) => void
    options: Array<{ value: string; label: string }>
  }) => (
    <select aria-label="Cost center" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">Select</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

describe("WorkerScheduleCostModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed", () => {
    const { container } = render(
      <WorkerScheduleCostModal
        open={false}
        workRelationshipRefId="wr-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={vi.fn()}
        onSchedule={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("enforces exact 100% total split before enabling submit", async () => {
    const user = userEvent.setup()
    const onSchedule = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerScheduleCostModal
        open
        workRelationshipRefId="wr-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onSchedule={onSchedule}
      />
    )

    const submitBtn = screen.getByRole("button", { name: /Schedule \(100%\)/i })
    expect(submitBtn).toBeDisabled()

    await user.selectOptions(screen.getByLabelText("Cost center"), "cc-1")
    expect(submitBtn).toBeEnabled()

    await user.click(screen.getByRole("button", { name: /add line/i }))
    const pctInputs = screen.getAllByRole("spinbutton")
    await user.clear(pctInputs[0])
    await user.type(pctInputs[0], "60")
    await user.clear(pctInputs[1])
    await user.type(pctInputs[1], "30")
    expect(screen.getByRole("button", { name: /Schedule \(90%\)/i })).toBeDisabled()

    const ccSelects = screen.getAllByLabelText("Cost center")
    await user.selectOptions(ccSelects[1], "cc-2")
    await user.clear(pctInputs[1])
    await user.type(pctInputs[1], "40")
    const enabledBtn = screen.getByRole("button", { name: /Schedule \(100%\)/i })
    expect(enabledBtn).toBeEnabled()

    await user.click(enabledBtn)
    expect(onSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        workRelationshipRefId: "wr-1",
        lines: [
          { costCenterRefId: "cc-1", percentage: 60 },
          { costCenterRefId: "cc-2", percentage: 40 },
        ],
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
