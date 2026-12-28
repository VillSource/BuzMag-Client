// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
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
