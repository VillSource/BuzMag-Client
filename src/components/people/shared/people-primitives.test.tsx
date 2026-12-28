// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PeopleLegalEntityFilter,
  PersonInitialsAvatar,
  TransactionStateBadge,
  WorkerStatusBadge,
} from "@/components/people/shared/people-primitives"

const mockSetActiveLegalEntityRefId = vi.fn()
const mockUseOrganizationContext = vi.fn(() => ({
  activeLegalEntityRefId: "le-1",
  setActiveLegalEntityRefId: mockSetActiveLegalEntityRefId,
}))
const mockUseOrgLegalEntityOptions = vi.fn(() => ({
  options: [
    { value: "le-1", label: "Acme Corp", description: null, disable: false, metadata: {} },
    { value: "le-2", label: "Beta Ltd", description: null, disable: false, metadata: {} },
  ],
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => mockUseOrganizationContext(),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => mockUseOrgLegalEntityOptions(),
}))

vi.mock("@/components/organization/shared/org-lookup-select", () => ({
  OrgLookupSelect: ({
    value,
    onValueChange,
    ariaLabel,
    emptyOptionLabel,
  }: {
    value: string
    onValueChange: (value: string) => void
    ariaLabel?: string
    emptyOptionLabel?: string
  }) => (
    <select aria-label={ariaLabel} value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="all">{emptyOptionLabel}</option>
      <option value="le-1">Acme Corp</option>
      <option value="le-2">Beta Ltd</option>
    </select>
  ),
}))

describe("people-primitives", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  describe("PersonInitialsAvatar", () => {
    it("renders initials for a full name", () => {
      render(<PersonInitialsAvatar fullName="Jane Doe" />)
      expect(screen.getByText("JD")).toBeInTheDocument()
    })

    it("handles empty name gracefully without crashing", () => {
      const { container } = render(<PersonInitialsAvatar fullName="" />)
      expect(container.firstChild).toBeInTheDocument()
    })
  })

  describe("WorkerStatusBadge", () => {
    it.each([
      ["Active", "default"],
      ["Terminated", "destructive"],
      ["Cancelled", "destructive"],
      ["OnLeave", "outline"],
      ["Suspended", "outline"],
      ["Probation", "outline"],
      ["PreHire", "outline"],
    ])("renders %s badge with %s variant styling", (status, variant) => {
      render(<WorkerStatusBadge status={status} />)
      const badge = screen.getByText(status)
      expect(badge).toBeInTheDocument()
      expect(badge).toHaveAttribute("data-variant", variant)
    })
  })

  describe("TransactionStateBadge", () => {
    it.each([
      ["Effective", "secondary"],
      ["Cancelled", "destructive"],
      ["Voided", "destructive"],
      ["Reverted", "destructive"],
      ["Scheduled", "outline"],
      ["Pending", "outline"],
    ])("renders %s badge with %s variant styling", (state, variant) => {
      render(<TransactionStateBadge state={state} />)
      const badge = screen.getByText(state)
      expect(badge).toBeInTheDocument()
      expect(badge).toHaveAttribute("data-variant", variant)
    })
  })

  describe("PeopleLegalEntityFilter", () => {
    it("displays current legal entity and updates context on change", async () => {
      const user = userEvent.setup()
      render(<PeopleLegalEntityFilter />)

      const select = screen.getByLabelText("Filter by legal entity")
      expect(select).toHaveValue("le-1")

      await user.selectOptions(select, "le-2")
      expect(mockSetActiveLegalEntityRefId).toHaveBeenCalledWith("le-2")
    })
  })
})
