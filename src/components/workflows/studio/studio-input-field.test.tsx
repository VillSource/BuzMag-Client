// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioInputField } from "./studio-input-field"

vi.mock("@/hooks/use-workflow-catalog", () => ({
  useActivityPropertyOptions: () => ({ data: [], isLoading: false }),
}))

vi.mock("@/components/workflows/studio/studio-input-value-body", () => ({
  StudioInputValueBody: ({ onBindVariable }: { onBindVariable: (id: string) => void }) => (
    <button type="button" onClick={() => onBindVariable("v1")}>
      Mock Bind
    </button>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("StudioInputField", () => {
  it("renders title, description, and correlationId warning for PublishEvent", async () => {
    const user = userEvent.setup()
    const onChangeActivity = vi.fn()
    render(
      <StudioInputField
        activity={{ id: "a1", type: "Elsa.PublishEvent" }}
        descriptor={{
          name: "correlationId",
          displayName: "Correlation ID",
          description: "Matches waiting workflows",
          typeName: "String",
        }}
        expressionDescriptors={[{ type: "Literal", displayName: "Literal" }]}
        variables={[{ id: "v1", name: "CorrId" }]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onChangeActivity={onChangeActivity}
      />
    )

    expect(screen.getByText("Correlation ID")).toBeInTheDocument()
    expect(screen.getByText("Matches waiting workflows")).toBeInTheDocument()
    expect(
      screen.getByText(/Empty correlation ID triggers all waiting instances/)
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Use current correlation ID" }))
    expect(onChangeActivity).toHaveBeenCalled()
  })
})
