// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SlotTelemetrySection } from "./instance-transition-telemetry"

const mockQuery = {
  isLoading: false,
  data: [] as Array<Record<string, unknown>>,
}

vi.mock("@/hooks/use-workflow-instances", () => ({
  useWorkflowActivityExecutions: () => mockQuery,
}))

afterEach(() => {
  cleanup()
  mockQuery.isLoading = false
  mockQuery.data = []
})

describe("SlotTelemetrySection", () => {
  it("renders loading, empty, and faulted record states", () => {
    mockQuery.isLoading = true
    const { rerender } = render(
      <SlotTelemetrySection instanceId="i1" activity={{ id: "a1", type: "Elsa.Http" }} />
    )
    expect(screen.getByText("Loading telemetry...")).toBeInTheDocument()

    mockQuery.isLoading = false
    rerender(<SlotTelemetrySection instanceId="i1" activity={{ id: "a1", type: "Elsa.Http" }} />)
    expect(screen.getByText("No execution records for this activity yet.")).toBeInTheDocument()

    mockQuery.data = [
      {
        id: "r1",
        status: "Faulted",
        exception: { message: "Connection refused" },
        outputs: { status: 503 },
      },
    ]
    rerender(<SlotTelemetrySection instanceId="i1" activity={{ id: "a1", type: "Elsa.Http" }} />)
    expect(screen.getByText("Connection refused")).toBeInTheDocument()
    expect(screen.getByText("Outputs")).toBeInTheDocument()
  })
})
