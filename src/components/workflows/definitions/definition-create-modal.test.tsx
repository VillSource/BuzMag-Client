// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DefinitionCreateModal } from "./definition-create-modal"

const mockGenerateUniqueWorkflowId = vi.fn().mockResolvedValue("wf-unique-1")

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/workflows/workflow-id-factory", () => ({
  generateUniqueWorkflowId: () => mockGenerateUniqueWorkflowId(),
}))

beforeEach(() => {
  mockGenerateUniqueWorkflowId.mockResolvedValue("wf-unique-1")
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("DefinitionCreateModal", () => {
  it("switches workflow kind and submits trimmed name and description", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    render(<DefinitionCreateModal open onOpenChange={vi.fn()} onCreate={onCreate} />)

    await user.click(screen.getByRole("button", { name: /state machine/i }))
    await user.type(screen.getByPlaceholderText("e.g. Purchase Order Approval"), "  PO Flow  ")
    await user.type(
      screen.getByPlaceholderText("Briefly describe the trigger and purpose of this workflow..."),
      "  Approve POs  "
    )
    await user.click(screen.getByRole("button", { name: "Create & Open Studio" }))

    expect(onCreate).toHaveBeenCalledWith({
      definitionId: "wf-unique-1",
      name: "PO Flow",
      description: "Approve POs",
      kind: "statemachine",
    })
  })

  it("blocks submission when workflow name is whitespace-only", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    render(<DefinitionCreateModal open onOpenChange={vi.fn()} onCreate={onCreate} />)

    await user.type(screen.getByPlaceholderText("e.g. Purchase Order Approval"), "   ")
    await user.click(screen.getByRole("button", { name: "Create & Open Studio" }))

    expect(mockGenerateUniqueWorkflowId).not.toHaveBeenCalled()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("shows error message when ID generation fails", async () => {
    const user = userEvent.setup()
    mockGenerateUniqueWorkflowId.mockRejectedValueOnce(new Error("Service unavailable"))
    render(<DefinitionCreateModal open onOpenChange={vi.fn()} onCreate={vi.fn()} />)

    await user.type(screen.getByPlaceholderText("e.g. Purchase Order Approval"), "My Flow")
    await user.click(screen.getByRole("button", { name: "Create & Open Studio" }))

    expect(await screen.findByText("Service unavailable")).toBeInTheDocument()
  })

  it("disables buttons while pending", () => {
    render(<DefinitionCreateModal open onOpenChange={vi.fn()} isPending onCreate={vi.fn()} />)
    expect(screen.getByRole("button", { name: "Creating..." })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
  })
})
