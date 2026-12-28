// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

describe("OrgRowActions", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("returns null when items array is empty", () => {
    const { container } = render(<OrgRowActions title="Row 1" items={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("opens dropdown menu on desktop and triggers action without bubbling", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onParentClick = vi.fn()

    render(
      <div onClick={onParentClick}>
        <OrgRowActions
          title="Acme"
          items={[
            { id: "edit", label: "Edit", onSelect },
            {
              id: "del",
              label: "Delete",
              variant: "destructive",
              separatorBefore: true,
              disabled: true,
              onSelect: vi.fn(),
            },
          ]}
        />
      </div>
    )

    await user.click(screen.getByRole("button", { name: "Actions for Acme" }))
    expect(onParentClick).not.toHaveBeenCalled()

    await user.click(await screen.findByRole("menuitem", { name: "Edit" }))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it("opens mobile action drawer and runs action on tap", async () => {
    const user = userEvent.setup()
    mockUseIsMobile.mockReturnValue(true)
    const onSelect = vi.fn()
    const onParentClick = vi.fn()

    render(
      <div onClick={onParentClick}>
        <OrgRowActions
          title="Acme Mobile"
          subtitle="ACME"
          items={[
            { id: "view", label: "View details", onSelect },
            {
              id: "delete",
              label: "Delete",
              variant: "destructive",
              separatorBefore: true,
              onSelect: vi.fn(),
            },
          ]}
        />
      </div>
    )

    await user.click(screen.getByRole("button", { name: "Actions for Acme Mobile" }))
    expect(onParentClick).not.toHaveBeenCalled()
    expect(await screen.findByText("ACME")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "View details" }))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})
