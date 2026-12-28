// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PersonSummaryDto } from "@/api/generated/types/PersonSummaryDto"
import { PersonsTable } from "@/components/people/persons/persons-table"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

const samplePerson = {
  referenceId: "per-1",
  title: "Ms.",
  fullName: "Jane Doe",
  internationalTitle: "Ms.",
  internationalFullName: "Jane Doe",
  nickname: "Janey",
  primaryWorkEmail: "jane@co.com",
  workPhone: "02-111",
  userId: "usr-1",
  isActive: true,
  activeRelationshipCount: 2,
} as PersonSummaryDto

describe("PersonsTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders desktop table and triggers onInspect when row is clicked", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(
      <PersonsTable
        items={[samplePerson]}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onHire={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("Bound")).toBeInTheDocument()
    expect(screen.getByText("2 active")).toBeInTheDocument()

    await user.click(screen.getByText(/Jane Doe \(Janey\)/))
    expect(onInspect).toHaveBeenCalledWith("per-1")
  })

  it("renders mobile list with engagements and User bound badges", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(
      <PersonsTable
        items={[samplePerson]}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onHire={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    expect(screen.getByText("2 engagements")).toBeInTheDocument()
    expect(screen.getByText("User bound")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /JD.*Jane Doe/i }))
    expect(onInspect).toHaveBeenCalledWith("per-1")
  })
})
