// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowRunTestModal } from "./workflow-run-test-modal"

const mockToastAdd = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: (args: unknown) => mockToastAdd(args) },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("WorkflowRunTestModal", () => {
  it("blocks invalid JSON input with error toast and does not call onRun", async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    render(
      <WorkflowRunTestModal
        open
        onOpenChange={vi.fn()}
        definitionId="def-1"
        workflowName="Order Flow"
        onRun={onRun}
      />
    )

    const textboxes = screen.getAllByRole("textbox")
    const jsonArea = textboxes.find((el) => el.tagName === "TEXTAREA") as HTMLTextAreaElement
    fireEvent.change(jsonArea, { target: { value: "{invalid json" } })
    await user.click(screen.getByRole("button", { name: "Start Execution" }))

    expect(onRun).not.toHaveBeenCalled()
    expect(mockToastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Invalid Input JSON" })
    )
  })

  it.each(["{}", '{"quantity": 2}'])("preserves explicitly entered input %s", async (inputJson) => {
    const user = userEvent.setup()
    const onRun = vi.fn().mockResolvedValue("inst-99")
    render(<WorkflowRunTestModal open onOpenChange={vi.fn()} definitionId="def-1" onRun={onRun} />)

    fireEvent.change(screen.getByRole("textbox", { name: /input payload json/i }), {
      target: { value: inputJson },
    })
    await user.click(screen.getByRole("button", { name: "Start Execution" }))

    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ inputJson }))
  })

  it("submits valid run request and shows success view with Go to Running", async () => {
    const user = userEvent.setup()
    const onRun = vi.fn().mockResolvedValue("inst-99")
    const onOpenRunning = vi.fn()

    render(
      <WorkflowRunTestModal
        open
        onOpenChange={vi.fn()}
        definitionId="def-1"
        workflowName="Order Flow"
        onRun={onRun}
        onOpenRunning={onOpenRunning}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. ORD-2026-0042"), "  ORD-7  ")
    await user.click(screen.getByRole("button", { name: "Start Execution" }))

    expect(onRun).toHaveBeenCalledWith({
      definitionId: "def-1",
      mode: "execute",
      versionOptions: "Latest",
      correlationId: "ORD-7",
      inputJson: undefined,
    })
    expect(await screen.findByText("Workflow execution sent")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Go to Running" }))
    expect(onOpenRunning).toHaveBeenCalledWith("inst-99")
  })
})
