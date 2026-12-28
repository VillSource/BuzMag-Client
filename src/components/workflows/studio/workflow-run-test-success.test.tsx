// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RunTestModalFooter, RunTestSuccessView } from "./workflow-run-test-success"

afterEach(() => {
  cleanup()
})

describe("RunTestModalFooter", () => {
  it("disables buttons while pending and renders Go to Running when result exists", async () => {
    const user = userEvent.setup()
    const onGoToRunning = vi.fn()
    const { rerender } = render(
      <RunTestModalFooter hasResult={false} isPending onClose={vi.fn()} />
    )
    expect(screen.getByRole("button", { name: "Starting..." })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()

    rerender(<RunTestModalFooter hasResult onClose={vi.fn()} onGoToRunning={onGoToRunning} />)
    await user.click(screen.getByRole("button", { name: "Go to Running" }))
    expect(onGoToRunning).toHaveBeenCalledTimes(1)
  })
})

describe("RunTestSuccessView", () => {
  it("displays dispatch copy, correlationId, instanceId, and triggers Run again", async () => {
    const user = userEvent.setup()
    const onRunAgain = vi.fn()
    render(
      <RunTestSuccessView
        result={{
          instanceId: "inst-42",
          mode: "dispatch",
          versionOptions: "Published",
          correlationId: "ORD-1",
        }}
        onRunAgain={onRunAgain}
      />
    )
    expect(screen.getByText("Workflow dispatch sent")).toBeInTheDocument()
    expect(screen.getByText("Dispatch (Async)")).toBeInTheDocument()
    expect(screen.getByText("ORD-1")).toBeInTheDocument()
    expect(screen.getByText("inst-42")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Run again" }))
    expect(onRunAgain).toHaveBeenCalledTimes(1)
  })
})
