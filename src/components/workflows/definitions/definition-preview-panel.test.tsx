// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { DefinitionPreviewPanel } from "./definition-preview-panel"

const mockDetailQuery = { data: undefined as Record<string, unknown> | undefined }
const mockVersionsQuery = { data: [] as LinkedWorkflowDefinitionSummary[] }

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionDetail: () => mockDetailQuery,
  useWorkflowDefinitionVersions: () => mockVersionsQuery,
}))

vi.mock("@/components/workflows/definitions/definition-preview-sections", () => ({
  DefinitionPreviewActions: ({ onOpenStudio }: { onOpenStudio: (id: string) => void }) => (
    <button type="button" onClick={() => onOpenStudio("def-1")}>
      Mock Studio Action
    </button>
  ),
  DefinitionPreviewLabelsAndVersions: ({ versions }: { versions: unknown[] }) => (
    <div>Versions:{versions.length}</div>
  ),
}))

afterEach(() => {
  cleanup()
  mockDetailQuery.data = undefined
  mockVersionsQuery.data = []
})

describe("DefinitionPreviewPanel", () => {
  it("returns null when summary is missing", () => {
    const { container } = render(
      <DefinitionPreviewPanel
        summary={null}
        open
        onOpenChange={vi.fn()}
        onOpenStudio={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={vi.fn()}
        onExport={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders flowchart counts and triggers delete for editable workflows", async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    mockDetailQuery.data = {
      root: { type: "Elsa.Flowchart", activities: [{ id: "a1" }] },
      variables: [{ id: "v1" }, { id: "v2" }],
    }
    mockVersionsQuery.data = [{ id: "v1", version: 1 }]
    const summary: LinkedWorkflowDefinitionSummary = {
      id: "id-1",
      definitionId: "def-1",
      name: "Approval",
      isPublished: true,
      version: 3,
      materializerName: "Json",
    }

    render(
      <DefinitionPreviewPanel
        summary={summary}
        open
        onOpenChange={vi.fn()}
        onOpenStudio={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={vi.fn()}
        onExport={vi.fn()}
        onDelete={onDelete}
      />
    )

    expect(screen.getByText("Approval")).toBeInTheDocument()
    expect(screen.getByText("Version v3")).toBeInTheDocument()
    expect(screen.getByText("1 step")).toBeInTheDocument()
    expect(screen.getByText("2 defined")).toBeInTheDocument()
    expect(screen.getByText("Versions:1")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete Workflow Definition" }))
    expect(onDelete).toHaveBeenCalledWith(summary)
  })

  it("hides delete button for readonly system definitions and shows state machine counts", () => {
    mockDetailQuery.data = {
      root: {
        type: "Elsa.StateMachine",
        states: [{ id: "s1" }, { id: "s2" }],
        transitions: [{ id: "t1" }],
      },
      variables: [],
    }
    render(
      <DefinitionPreviewPanel
        summary={{ id: "sys-1", definitionId: "sys-1", isReadonly: true }}
        open
        onOpenChange={vi.fn()}
        onOpenStudio={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={vi.fn()}
        onExport={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Untitled Workflow")).toBeInTheDocument()
    expect(screen.getByText("2 states · 1 transitions")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Delete Workflow Definition" })
    ).not.toBeInTheDocument()
  })
})
