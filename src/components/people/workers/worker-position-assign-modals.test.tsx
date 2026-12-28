// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerAssignSeatModal } from "@/components/people/workers/worker-position-assign-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgPositionLookupOptions: () => ({
    options: [
      { value: "pos-1", label: "Senior Engineer", description: null, disable: false, metadata: {} },
    ],
  }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleAssignmentTypeOptions: () => ({
    options: [
      { value: "Primary", label: "Primary", description: null, disable: false, metadata: {} },
      { value: "Secondary", label: "Secondary", description: null, disable: false, metadata: {} },
    ],
  }),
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

describe("WorkerAssignSeatModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed", () => {
    const { container } = render(
      <WorkerAssignSeatModal
        open={false}
        workRelationshipRefId="wr-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={vi.fn()}
        onAssign={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("auto-checks isPrimary when Primary assignment type is chosen and submits payload", async () => {
    const user = userEvent.setup()
    const onAssign = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerAssignSeatModal
        open
        workRelationshipRefId="wr-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onAssign={onAssign}
      />
    )

    const submitBtn = screen.getByRole("button", { name: "Assign seat" })
    expect(submitBtn).toBeDisabled()

    await user.selectOptions(screen.getByLabelText("Select position..."), "pos-1")
    await user.selectOptions(screen.getByLabelText("Type"), "Primary")
    expect(submitBtn).toBeEnabled()

    await user.click(submitBtn)
    expect(onAssign).toHaveBeenCalledWith(
      expect.objectContaining({
        workRelationshipRefId: "wr-1",
        positionRefId: "pos-1",
        assignmentType: "Primary",
        isPrimary: true,
        ftePercentage: 100,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
