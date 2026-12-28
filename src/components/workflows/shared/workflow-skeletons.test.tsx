// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { WorkflowCanvasSkeleton, WorkflowListSkeleton } from "./workflow-skeletons"

afterEach(() => {
  cleanup()
})

describe("WorkflowListSkeleton", () => {
  it("renders accessible loading status", () => {
    render(<WorkflowListSkeleton rows={3} />)
    expect(screen.getByRole("status", { name: "Loading workflows" })).toBeInTheDocument()
  })

  it("handles zero rows without crashing", () => {
    render(<WorkflowListSkeleton rows={0} />)
    expect(screen.getByRole("status", { name: "Loading workflows" })).toBeInTheDocument()
  })
})

describe("WorkflowCanvasSkeleton", () => {
  it("renders default and custom labels", () => {
    const { rerender } = render(<WorkflowCanvasSkeleton />)
    expect(screen.getByRole("status", { name: "Loading workflow..." })).toBeInTheDocument()

    rerender(<WorkflowCanvasSkeleton label="Loading studio..." />)
    expect(screen.getByRole("status", { name: "Loading studio..." })).toBeInTheDocument()
  })
})
