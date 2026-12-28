// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LabelFormModal } from "./label-form-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

afterEach(() => {
  cleanup()
})

describe("LabelFormModal", () => {
  it("creates a label with name, description, and default color", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<LabelFormModal open onOpenChange={vi.fn()} initial={null} onSave={onSave} />)

    expect(screen.getByText("Create Workflow Label")).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText("e.g. HR Onboarding"), "Finance")
    await user.type(screen.getByPlaceholderText("Optional description..."), "Billing flows")
    await user.click(screen.getByRole("button", { name: "Save Label" }))

    expect(onSave).toHaveBeenCalledWith({
      name: "Finance",
      description: "Billing flows",
      color: "#3b82f6",
    })
  })

  it("blocks submission when name is whitespace-only", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<LabelFormModal open onOpenChange={vi.fn()} initial={null} onSave={onSave} />)

    await user.type(screen.getByPlaceholderText("e.g. HR Onboarding"), "   ")
    await user.click(screen.getByRole("button", { name: "Save Label" }))

    expect(onSave).not.toHaveBeenCalled()
  })

  it("populates fields when editing an existing label and disables actions while pending", () => {
    render(
      <LabelFormModal
        open
        onOpenChange={vi.fn()}
        isPending
        initial={{ id: "l1", name: "Ops", description: "Ops tag", color: "#10b981" }}
        onSave={vi.fn()}
      />
    )
    expect(screen.getByText("Edit Workflow Label")).toBeInTheDocument()
    expect(screen.getByDisplayValue("Ops")).toBeInTheDocument()
    expect(screen.getByDisplayValue("Ops tag")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
  })
})
