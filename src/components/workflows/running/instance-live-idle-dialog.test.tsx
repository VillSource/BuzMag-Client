// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceLiveIdleGuard } from "./instance-live-idle-dialog"

let capturedOnIdle: (() => void) | null = null

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-idle-live-pause", () => ({
  useIdleLivePause: ({ onIdle }: { onIdle: () => void }) => {
    capturedOnIdle = onIdle
  },
}))

afterEach(() => {
  cleanup()
  capturedOnIdle = null
})

describe("InstanceLiveIdleGuard", () => {
  it("pauses on idle, opens dialog, and resumes monitoring on confirmation", async () => {
    const user = userEvent.setup()
    const onPause = vi.fn()
    const onResume = vi.fn()

    render(
      <InstanceLiveIdleGuard autoPoll status="Running" onPause={onPause} onResume={onResume} />
    )
    expect(screen.queryByText("Still monitoring live execution?")).not.toBeInTheDocument()

    const { act } = await import("@testing-library/react")
    act(() => {
      capturedOnIdle?.()
    })

    expect(onPause).toHaveBeenCalledTimes(1)
    expect(await screen.findByText("Still monitoring live execution?")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Continue monitoring" }))
    expect(onResume).toHaveBeenCalledTimes(1)
  })
})
