// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  WorkersListBody,
  WorkersToolbar,
} from "@/components/people/workers/workers-workspace-parts"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/people/shared/people-primitives", () => ({
  PeopleLegalEntityFilter: () => <div data-testid="le-filter" />,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleWorkerTypeOptions: () => ({ options: [] }),
  usePeopleRelationshipStatusOptions: () => ({ options: [] }),
}))

describe("workers-workspace-parts", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows Clear button when filters are active and Hire worker icon button on mobile", async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()
    const onOpenHire = vi.fn()

    render(
      <WorkersToolbar
        isMobile
        state={{ keyword: "emp", workerType: "all", status: "all", asOfDate: "" }}
        onPatch={vi.fn()}
        onReset={onReset}
        onOpenHire={onOpenHire}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onReset).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Hire worker" }))
    expect(onOpenHire).toHaveBeenCalledTimes(1)
  })

  it("renders error and empty states in WorkersListBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onOpenHire = vi.fn()

    const { rerender } = render(
      <WorkersListBody
        isLoading={false}
        isError
        items={[]}
        onRetry={onRetry}
        onOpenHire={onOpenHire}
        onInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onOpenPerson={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(
      <WorkersListBody
        isLoading={false}
        isError={false}
        items={[]}
        onRetry={onRetry}
        onOpenHire={onOpenHire}
        onInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onOpenPerson={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: /hire worker/i }))
    expect(onOpenHire).toHaveBeenCalledTimes(1)
  })
})
