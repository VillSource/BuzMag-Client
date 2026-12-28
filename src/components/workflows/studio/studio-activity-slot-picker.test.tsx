// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioActivitySlotCard } from "./studio-activity-slot-picker"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/workflows/studio/studio-input-field", () => ({
  StudioInputField: ({ descriptor }: { descriptor: { name?: string } }) => (
    <div>InputField:{descriptor.name}</div>
  ),
}))

vi.mock("@/components/workflows/studio/studio-slot-outputs-section", () => ({
  StudioSlotOutputsSection: () => <div>SlotOutputs</div>,
}))

afterEach(() => {
  cleanup()
})

describe("StudioActivitySlotCard", () => {
  const baseProps = {
    title: "Entry Action",
    descriptorMap: new Map(),
    categorizedDescriptors: [],
    expressionDescriptors: [],
    variables: [],
    workflowInputs: [],
    workflowOutputs: [],
    onChangeActivity: vi.fn(),
  }

  it("renders empty slot controls and opens subflow", async () => {
    const user = userEvent.setup()
    const onOpenSubflow = vi.fn()
    render(<StudioActivitySlotCard {...baseProps} activity={null} onOpenSubflow={onOpenSubflow} />)
    expect(screen.getByRole("button", { name: "Select Activity" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Sequence" }))
    expect(onOpenSubflow).toHaveBeenCalledWith("sequence")
  })

  it("renders container slot card and clears slot", async () => {
    const user = userEvent.setup()
    const onChangeActivity = vi.fn()
    render(
      <StudioActivitySlotCard
        {...baseProps}
        onChangeActivity={onChangeActivity}
        activity={{
          id: "c1",
          type: "Elsa.Sequence",
          name: "My Seq",
          activities: [{ id: "a1", type: "Elsa.WriteLine" }],
        }}
        onOpenSubflow={vi.fn()}
      />
    )
    expect(screen.getByText("Sequence")).toBeInTheDocument()
    expect(screen.getByText("1 step")).toBeInTheDocument()
    await user.click(screen.getByTitle("Clear slot"))
    expect(onChangeActivity).toHaveBeenCalledWith(null)
  })
})
