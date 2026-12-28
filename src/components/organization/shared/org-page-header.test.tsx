// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  OrgDetailPageHeader,
  OrgPageHeader,
} from "@/components/organization/shared/org-page-header"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

describe("OrgPageHeader", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders title, description, count badge, and action on desktop", () => {
    render(
      <OrgPageHeader
        title="Legal Entities"
        description="Manage registered companies"
        count={12}
        action={<button type="button">Add Entity</button>}
      />
    )

    expect(screen.getByRole("heading", { name: "Legal Entities" })).toBeInTheDocument()
    expect(screen.getByText("Manage registered companies")).toBeInTheDocument()
    expect(screen.getByText("12")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Add Entity" })).toBeInTheDocument()
  })

  it("renders zero count badge properly", () => {
    render(<OrgPageHeader title="Empty" description="None" count={0} />)
    expect(screen.getByText("0")).toBeInTheDocument()
  })

  it("returns null on mobile", () => {
    mockUseIsMobile.mockReturnValue(true)
    const { container } = render(<OrgPageHeader title="Hidden" description="Mobile hidden" />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("OrgDetailPageHeader", () => {
  afterEach(cleanup)

  it("renders header details and triggers onBack", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(
      <OrgDetailPageHeader
        backLabel="Back to entities"
        onBack={onBack}
        title="Acme Corp"
        subtitle="ACME-01"
        badges={<span>Active</span>}
        actions={<button type="button">Edit</button>}
      />
    )

    expect(screen.getByRole("heading", { name: "Acme Corp" })).toBeInTheDocument()
    expect(screen.getByText("ACME-01")).toBeInTheDocument()
    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back to entities" }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })
})
