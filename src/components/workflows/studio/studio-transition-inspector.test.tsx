// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioTransitionInspector } from "./studio-transition-inspector"

vi.mock("@/components/workflows/studio/studio-activity-slot-picker", () => ({
  StudioActivitySlotCard: ({ title }: { title: string }) => <div>Slot:{title}</div>,
}))

vi.mock("@/components/workflows/studio/studio-js-expression-editor", () => ({
  StudioJsExpressionEditor: ({ value }: { value: string }) => (
    <div data-testid="js-cond">{value}</div>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("StudioTransitionInspector", () => {
  it("renders identity fields, trigger/action slots, toggles condition, and deletes transition", async () => {
    const user = userEvent.setup()
    const onUpdateTransition = vi.fn()
    const onDeleteTransition = vi.fn()

    render(
      <StudioTransitionInspector
        edge={{
          id: "e1",
          source: "Draft",
          target: "Approved",
          data: {
            transition: {
              from: "Draft",
              to: "Approved",
              displayName: "Approve",
              condition: null,
            },
          },
        }}
        states={[]}
        descriptorMap={new Map()}
        categorizedDescriptors={[]}
        expressionDescriptors={[]}
        variables={[]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onUpdateTransition={onUpdateTransition}
        onDeleteTransition={onDeleteTransition}
      />
    )

    expect(screen.getByText("Slot:WHEN · Trigger")).toBeInTheDocument()
    expect(screen.getByText("Slot:THEN · Action")).toBeInTheDocument()

    await user.click(screen.getByRole("switch"))
    expect(onUpdateTransition).toHaveBeenCalled()

    await user.click(screen.getByTitle("Delete transition"))
    expect(onDeleteTransition).toHaveBeenCalledWith("e1")
  })
})
