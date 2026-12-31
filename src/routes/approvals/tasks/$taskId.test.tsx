// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/approvals/routes/approval-route-pages", () => ({
  ApprovalTaskDetailRoutePage: () => (
    <div data-testid="approval-task-detail-route-page">ApprovalTaskDetailRoutePage</div>
  ),
}))

import { Route } from "./$taskId"

function parseSearch(search: Record<string, unknown>) {
  const validator = Route.options.validateSearch as
    | ((input: Record<string, unknown>) => Record<string, unknown>)
    | undefined
  expect(validator).toBeDefined()
  return validator?.(search)
}

afterEach(() => {
  cleanup()
})

describe("/approvals/tasks/$taskId route", () => {
  it("wires ApprovalTaskDetailRoutePage as route component", async () => {
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("approval-task-detail-route-page")).toBeInTheDocument()
  })

  it("accepts valid from enum values and trimmed assignmentId", () => {
    expect(parseSearch({ from: "awaiting", assignmentId: "  asg-123  " })).toEqual({
      from: "awaiting",
      assignmentId: "asg-123",
    })
    expect(parseSearch({ from: "reviewed", assignmentId: "past" })).toEqual({
      from: "reviewed",
      assignmentId: "past",
    })
    expect(parseSearch({ from: "my-tasks", assignmentId: "asg-456" })).toEqual({
      from: "my-tasks",
      assignmentId: "asg-456",
    })
  })

  it("drops missing, empty, whitespace-only, and wrong-typed search params", () => {
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ from: "", assignmentId: "" })).toEqual({})
    expect(parseSearch({ from: "   ", assignmentId: "   \t\n  " })).toEqual({})
    expect(parseSearch({ from: "invalid", assignmentId: 42 })).toEqual({})
    expect(parseSearch({ from: "javascript:alert(1)", assignmentId: null })).toEqual({})
    expect(parseSearch({ from: ["awaiting"], assignmentId: { id: "1" }, extra: "drop" })).toEqual(
      {}
    )
  })
})
