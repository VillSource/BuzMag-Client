// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioWorkflowPropertiesTab } from "./studio-workflow-settings-tabs"

const mockAssignDefinitionLabels = vi.fn().mockResolvedValue(undefined)

vi.mock("@/hooks/use-workflow-labels", () => ({
  useWorkflowLabelsQuery: () => ({
    labels: [{ id: "l1", name: "Ops", color: "#3b82f6", description: "" }],
  }),
  useDefinitionLabelsQuery: () => ({ labelIds: [] }),
  useWorkflowLabelMutations: () => ({
    assignDefinitionLabels: mockAssignDefinitionLabels,
    isAssigningLabels: false,
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("StudioWorkflowPropertiesTab", () => {
  it("keeps long API names and strategy labels readable without saving line breaks", () => {
    const name = "PurchaseOrderApprover".repeat(6)
    const label = "WorkflowActivationStrategy".repeat(5)
    const onUpdateMeta = vi.fn()
    render(
      <StudioWorkflowPropertiesTab
        model={{ links: null, name, options: { activationStrategyType: "strategy" } }}
        activationStrategies={[{ value: "strategy", label }]}
        incidentStrategies={[]}
        onUpdateMeta={onUpdateMeta}
      />
    )

    const field = screen.getByDisplayValue(name)
    expect(screen.getByRole("combobox")).toHaveTextContent(label)
    fireEvent.change(field, { target: { value: name + "\nApproval" } })
    expect(onUpdateMeta).toHaveBeenCalledWith({ name: name + "Approval" })
  })

  it("updates name, toggles usableAsActivity, and assigns label", async () => {
    const user = userEvent.setup()
    const onUpdateMeta = vi.fn()
    render(
      <StudioWorkflowPropertiesTab
        model={{
          id: "m1",
          definitionId: "d1",
          name: "Flow",
          description: "Desc",
          options: {},
        }}
        activationStrategies={[]}
        incidentStrategies={[]}
        onUpdateMeta={onUpdateMeta}
      />
    )

    await user.type(screen.getByDisplayValue("Flow"), "X")
    expect(onUpdateMeta).toHaveBeenCalledWith({ name: "FlowX" })

    await user.click(screen.getByRole("switch"))
    expect(onUpdateMeta).toHaveBeenCalledWith(expect.objectContaining({ usableAsActivity: true }))

    await user.click(screen.getByRole("button", { name: "Ops" }))
    expect(mockAssignDefinitionLabels).toHaveBeenCalledWith("m1", ["l1"])
  })
})
