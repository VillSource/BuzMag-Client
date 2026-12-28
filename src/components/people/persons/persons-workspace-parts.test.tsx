// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PersonsListBody,
  PersonsToolbar,
} from "@/components/people/persons/persons-workspace-parts"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/people/shared/people-primitives", () => ({
  PeopleLegalEntityFilter: () => <div data-testid="le-filter" />,
}))

describe("persons-workspace-parts", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows Clear button when filters are active and Add person icon button on mobile", async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()
    const onOpenCreate = vi.fn()

    render(
      <PersonsToolbar
        isMobile
        state={{ keyword: "jane", boundFilter: "all", statusFilter: "all" }}
        onPatch={vi.fn()}
        onReset={onReset}
        onOpenCreate={onOpenCreate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onReset).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Add person" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })

  it("renders error and empty states in PersonsListBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()

    const { rerender } = render(
      <PersonsListBody
        isLoading={false}
        isError
        items={[]}
        onRetry={onRetry}
        onCreate={onCreate}
        onInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onHire={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(
      <PersonsListBody
        isLoading={false}
        isError={false}
        items={[]}
        onRetry={onRetry}
        onCreate={onCreate}
        onInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onHire={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: /add person/i }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})
