// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  WorkflowDefinitionsRoute,
  WorkflowInstanceExecutionRoute,
  WorkflowLabelsRoute,
  WorkflowRunningRoute,
  WorkflowStudioRoute,
  WorkflowsLayoutRoute,
} from "./workflow-route-pages"

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div data-testid="outlet" />,
  useParams: ({ from }: { from: string }) =>
    from.includes("definitionId") ? { definitionId: "def-123" } : { instanceId: "inst-456" },
}))

vi.mock("@/components/workflows/definitions/definitions-workspace", () => ({
  WorkflowDefinitionsWorkspace: () => <div>Definitions Workspace</div>,
}))

vi.mock("@/components/workflows/labels/labels-workspace", () => ({
  WorkflowLabelsWorkspace: () => <div>Labels Workspace</div>,
}))

vi.mock("@/components/workflows/running/instances-workspace", () => ({
  WorkflowInstancesWorkspace: () => <div>Instances Workspace</div>,
}))

vi.mock("@/components/workflows/running/instance-execution-workspace", () => ({
  WorkflowInstanceExecutionWorkspace: ({ instanceId }: { instanceId: string }) => (
    <div>Execution Workspace:{instanceId}</div>
  ),
}))

vi.mock("@/components/workflows/studio/workflow-studio-workspace", () => ({
  WorkflowStudioWorkspace: ({ definitionId }: { definitionId: string }) => (
    <div>Studio Workspace:{definitionId}</div>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("workflow-route-pages", () => {
  it("renders layout outlet and all route workspace wrappers", () => {
    render(
      <div>
        <WorkflowsLayoutRoute />
        <WorkflowDefinitionsRoute />
        <WorkflowStudioRoute />
        <WorkflowRunningRoute />
        <WorkflowInstanceExecutionRoute />
        <WorkflowLabelsRoute />
      </div>
    )
    expect(screen.getByTestId("outlet")).toBeInTheDocument()
    expect(screen.getByText("Definitions Workspace")).toBeInTheDocument()
    expect(screen.getByText("Studio Workspace:def-123")).toBeInTheDocument()
    expect(screen.getByText("Instances Workspace")).toBeInTheDocument()
    expect(screen.getByText("Execution Workspace:inst-456")).toBeInTheDocument()
    expect(screen.getByText("Labels Workspace")).toBeInTheDocument()
  })
})
