// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  UnitTypeInspectPanel,
  UnitTypesBody,
  UnitTypesToolbar,
} from "@/components/organization/units/unit-types-parts"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

describe("unit-types-parts", () => {
  afterEach(cleanup)

  it("renders toolbar and triggers search and add callbacks", async () => {
    const user = userEvent.setup()
    const onPatch = vi.fn()
    const onOpenCreate = vi.fn()
    render(
      <UnitTypesToolbar
        filters={{ pageNumber: 1, pageSize: 10, keyword: "", statusFilter: "all" }}
        onPatch={onPatch}
        onOpenCreate={onOpenCreate}
      />
    )
    await user.type(screen.getByPlaceholderText("Search unit types..."), "d")
    expect(onPatch).toHaveBeenCalledWith({ keyword: "d", pageNumber: 1 })
    await user.click(screen.getByRole("button", { name: "Add unit type" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })

  it("renders UnitTypeInspectPanel and opens full page", async () => {
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()
    render(
      <UnitTypeInspectPanel
        inspectRefId="ut-1"
        detail={{
          refId: "ut-1",
          code: "DEPT",
          name: "Department",
          intlName: "Dept",
          level: 2,
          isActive: true,
        }}
        onClose={vi.fn()}
        onOpenFullPage={onOpenFullPage}
      />
    )
    await user.click(screen.getByRole("button", { name: "Full page" }))
    expect(onOpenFullPage).toHaveBeenCalledWith("ut-1")
  })

  it("renders loading, error, and empty states in UnitTypesBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()
    const base = {
      items: [],
      onRetry,
      onCreate,
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onEdit: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<UnitTypesBody {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    rerender(<UnitTypesBody {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<UnitTypesBody {...base} isLoading={false} isError={false} />)
    await user.click(screen.getByRole("button", { name: "Add unit type" }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})
