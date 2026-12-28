// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { EmergencyContactDto } from "@/api/generated/types/EmergencyContactDto"
import { PersonEmergencyContactModal } from "@/components/people/persons/person-emergency-contact-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("PersonEmergencyContactModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed", () => {
    const { container } = render(
      <PersonEmergencyContactModal
        open={false}
        item={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("blocks invalid priority < 1 and submits valid trimmed contact with null secondary phone", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <PersonEmergencyContactModal
        open
        item={null}
        isPending={false}
        onOpenChange={onOpenChange}
        onSave={onSave}
      />
    )

    const saveBtn = screen.getByRole("button", { name: "Save contact" })
    expect(saveBtn).toBeDisabled()

    const textboxes = screen.getAllByRole("textbox")
    await user.type(textboxes[0], "  John Doe  ")
    await user.type(textboxes[1], "  Spouse  ")
    await user.type(textboxes[2], "  089-123-4567  ")
    await user.type(textboxes[3], "   ")

    const priorityInput = screen.getByRole("spinbutton")
    await user.clear(priorityInput)
    await user.type(priorityInput, "0")
    expect(priorityInput).toBeInvalid()

    await user.click(saveBtn)
    expect(onSave).not.toHaveBeenCalled()

    await user.clear(priorityInput)
    await user.type(priorityInput, "2")
    await user.click(saveBtn)

    expect(onSave).toHaveBeenCalledWith({
      emergencyContactRefId: null,
      contactName: "John Doe",
      relationship: "Spouse",
      primaryPhone: "089-123-4567",
      secondaryPhone: null,
      priorityOrder: 2,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("prefills existing contact fields when editing", () => {
    render(
      <PersonEmergencyContactModal
        open
        item={
          {
            referenceId: "ec-1",
            contactName: "Mary Doe",
            relationship: "Parent",
            primaryPhone: "081-000-0000",
            secondaryPhone: "082-000-0000",
            priorityOrder: 2,
          } as EmergencyContactDto
        }
        isPending={false}
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
      />
    )

    expect(screen.getByText("Edit emergency contact")).toBeInTheDocument()
    expect(screen.getByDisplayValue("Mary Doe")).toBeInTheDocument()
    expect(screen.getByDisplayValue("Parent")).toBeInTheDocument()
    expect(screen.getByDisplayValue("2")).toBeInTheDocument()
  })
})
