// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  DefinitionPreviewActions,
  DefinitionPreviewLabelsAndVersions,
} from "./definition-preview-sections"

const mockAssignDefinitionLabels = vi.fn().mockResolvedValue(undefined)

vi.mock("@/hooks/use-workflow-labels", () => ({
  useWorkflowLabelsQuery: () => ({
    labels: [
      { id: "l1", name: "Finance", color: "#3b82f6", description: "" },
      { id: "l2", name: "HR", color: "#10b981", description: "" },
    ],
  }),
  useDefinitionLabelsQuery: () => ({
    labelIds: ["l1"],
  }),
  useWorkflowLabelMutations: () => ({
    assignDefinitionLabels: mockAssignDefinitionLabels,
    isAssigningLabels: false,
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("DefinitionPreviewActions", () => {
  it("shows Unpublish for published editable workflow and calls all handlers", async () => {
    const user = userEvent.setup()
    const onOpenStudio = vi.fn()
    const onRunTest = vi.fn()
    const onRetract = vi.fn()
    const onExport = vi.fn()
    const summary = { definitionId: "def-1", isPublished: true, isReadonly: false }

    render(
      <DefinitionPreviewActions
        summary={summary}
        defId="def-1"
        onOpenStudio={onOpenStudio}
        onRunTest={onRunTest}
        onPublish={vi.fn()}
        onRetract={onRetract}
        onExport={onExport}
      />
    )

    await user.click(screen.getByRole("button", { name: "Open Visual Studio" }))
    await user.click(screen.getByRole("button", { name: "Run" }))
    await user.click(screen.getByRole("button", { name: "Unpublish" }))
    await user.click(screen.getByRole("button", { name: "Export" }))

    expect(onOpenStudio).toHaveBeenCalledWith("def-1")
    expect(onRunTest).toHaveBeenCalledWith(summary)
    expect(onRetract).toHaveBeenCalledWith("def-1")
    expect(onExport).toHaveBeenCalledWith(summary)
  })

  it("shows Publish for draft and hides Publish/Unpublish for readonly", async () => {
    const user = userEvent.setup()
    const onPublish = vi.fn()
    const { rerender } = render(
      <DefinitionPreviewActions
        summary={{ definitionId: "d1", isPublished: false }}
        defId="d1"
        onOpenStudio={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={onPublish}
        onRetract={vi.fn()}
        onExport={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: "Publish" }))
    expect(onPublish).toHaveBeenCalledWith("d1")

    rerender(
      <DefinitionPreviewActions
        summary={{ definitionId: "d1", isReadonly: true, isPublished: true }}
        defId="d1"
        onOpenStudio={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={vi.fn()}
        onExport={vi.fn()}
      />
    )
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Unpublish" })).not.toBeInTheDocument()
  })
})

describe("DefinitionPreviewLabelsAndVersions", () => {
  it("toggles labels and displays at most 6 versions", async () => {
    const user = userEvent.setup()
    const versions = Array.from({ length: 8 }, (_, idx) => ({
      id: `v-${idx}`,
      version: idx + 1,
      isPublished: idx === 0,
    }))
    render(
      <DefinitionPreviewLabelsAndVersions
        summary={{ id: "def-1", isReadonly: false }}
        labelTargetId="def-1"
        versions={versions}
      />
    )

    expect(screen.getByText("Version History (8)")).toBeInTheDocument()
    expect(screen.getByText("v6")).toBeInTheDocument()
    expect(screen.queryByText("v7")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Finance" }))
    expect(mockAssignDefinitionLabels).toHaveBeenCalledWith("def-1", [])
    await user.click(screen.getByRole("button", { name: "HR" }))
    expect(mockAssignDefinitionLabels).toHaveBeenCalledWith("def-1", ["l1", "l2"])
  })
})
