// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StorageDriverSelect, resolveStorageLabel } from "./studio-storage-driver-select"

afterEach(() => {
  cleanup()
})

describe("resolveStorageLabel", () => {
  it("returns Default for empty, matched label, or shortened driver name", () => {
    const options = [{ label: "Workflow Instance", value: "Elsa.WorkflowInstanceStorageDriver" }]
    expect(resolveStorageLabel(null, options)).toBe("Default")
    expect(resolveStorageLabel("Elsa.WorkflowInstanceStorageDriver", options)).toBe(
      "Workflow Instance"
    )
    expect(resolveStorageLabel("Custom.MemoryStorageDriver", options)).toBe("Memory")
  })
})

describe("StorageDriverSelect", () => {
  it("displays resolved label and selected description when enabled", () => {
    render(
      <StorageDriverSelect
        value="Elsa.WorkflowInstanceStorageDriver"
        options={[
          {
            label: "Workflow Instance",
            value: "Elsa.WorkflowInstanceStorageDriver",
            description: "Persisted with workflow instance state",
          },
        ]}
        showSelectedDescription
        onChange={vi.fn()}
      />
    )
    expect(screen.getByText("Workflow Instance")).toBeInTheDocument()
    expect(screen.getByText("Persisted with workflow instance state")).toBeInTheDocument()
  })
})
