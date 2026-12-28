// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LeaveSetupWorkspace } from "@/components/people/leave/setup/leave-setup-workspace"

vi.mock("@/components/people/leave/setup/leave-types-tab", () => ({
  LeaveTypesTab: () => <div data-testid="leave-types-tab" />,
}))

vi.mock("@/components/people/leave/setup/leave-policies-tab", () => ({
  LeavePoliciesTab: () => <div data-testid="leave-policies-tab" />,
}))

vi.mock("@/components/people/leave/setup/leave-workflow-bindings-tab", () => ({
  LeaveWorkflowBindingsTab: () => <div data-testid="leave-workflow-bindings-tab" />,
}))

describe("LeaveSetupWorkspace", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders Leave Setup tabs and switches between Types, Policies, and Workflow Bindings", async () => {
    const user = userEvent.setup()
    render(<LeaveSetupWorkspace />)

    expect(screen.getByText("Leave Setup")).toBeInTheDocument()
    expect(screen.getByTestId("leave-types-tab")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Leave Policies" }))
    expect(screen.getByTestId("leave-policies-tab")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Workflow Bindings" }))
    expect(screen.getByTestId("leave-workflow-bindings-tab")).toBeInTheDocument()
  })
})
