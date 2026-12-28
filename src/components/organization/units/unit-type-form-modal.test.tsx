// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UnitTypeFormModal } from "@/components/organization/units/unit-type-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

describe("UnitTypeFormModal", () => {
  afterEach(cleanup)

  it("blocks submit on whitespace-only fields on create", async () => {
    const user = userEvent.setup()
    render(
      <UnitTypeFormModal
        open
        item={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    await user.type(screen.getByPlaceholderText("e.g. DEPT"), "   ")
    expect(screen.getByRole("button", { name: "Create type" })).toBeDisabled()
  })

  it("submits numeric level and trimmed fields on edit", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()
    render(
      <UnitTypeFormModal
        open
        item={{
          refId: "ut-1",
          code: "DEPT",
          name: "Department",
          intlName: "Dept",
          level: 2,
          isActive: true,
        }}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith("ut-1", {
        code: "DEPT",
        name: "Department",
        intlName: "Dept",
        level: 2,
        description: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
