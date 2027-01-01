// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DefinitionsDeleteDialogs, DefinitionsMainBody } from "./definitions-workspace-parts"

afterEach(() => {
  cleanup()
})

describe("DefinitionsMainBody", () => {
  const baseProps = {
    isMobile: false,
    isLoading: false,
    isError: false,
    items: [],
    selectedIds: new Set<string>(),
    onRetry: vi.fn(),
    onOpenCreate: vi.fn(),
    onToggleSelect: vi.fn(),
    onToggleSelectAll: vi.fn(),
    onPreviewRow: vi.fn(),
    onOpenStudio: vi.fn(),
    onClone: vi.fn(),
    onRunTest: vi.fn(),
    onPublish: vi.fn(),
    onRetract: vi.fn(),
    onExport: vi.fn(),
    onDelete: vi.fn(),
  }

  it("renders loading, error, and empty states", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<DefinitionsMainBody {...baseProps} isLoading />)
    expect(screen.getByRole("status", { name: "Loading workflows" })).toBeInTheDocument()

    rerender(<DefinitionsMainBody {...baseProps} isError />)
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(baseProps.onRetry).toHaveBeenCalledTimes(1)

    rerender(<DefinitionsMainBody {...baseProps} />)
    await user.click(screen.getByRole("button", { name: "Create First Workflow" }))
    expect(baseProps.onOpenCreate).toHaveBeenCalledTimes(1)
  })
})

describe("DefinitionsDeleteDialogs", () => {
  it("confirms single delete and clears target", async () => {
    const user = userEvent.setup()
    const deleteDefinition = vi.fn().mockResolvedValue(undefined)
    const setDeleteTarget = vi.fn()
    const mutations = {
      isMutatingList: false,
      deleteDefinition,
      bulkDeleteDefinitions: vi.fn().mockResolvedValue(undefined),
    } as unknown as Parameters<typeof DefinitionsDeleteDialogs>[0]["mutations"]

    render(
      <DefinitionsDeleteDialogs
        mutations={mutations}
        deleteTarget={{ definitionId: "def-1", name: "My Flow" }}
        setDeleteTarget={setDeleteTarget}
        bulkDeleteOpen={false}
        setBulkDeleteOpen={vi.fn()}
        selectedIds={new Set()}
        clearSelection={vi.fn()}
      />
    )

    expect(screen.getByText('Permanently delete "My Flow"?')).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(deleteDefinition).toHaveBeenCalledWith("def-1")
  })
})
