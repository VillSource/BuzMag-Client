// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobFamilyFormModal } from "@/components/organization/jobs/job-family-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

describe("JobFamilyFormModal", () => {
  afterEach(cleanup)

  it("rejects whitespace-only required fields on create", async () => {
    const user = userEvent.setup()
    render(
      <JobFamilyFormModal
        open
        item={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    await user.type(screen.getByPlaceholderText("e.g. ENG"), "   ")
    expect(screen.getByRole("button", { name: "Create family" })).toBeDisabled()
  })

  it("submits trimmed payload on edit and closes modal", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()
    render(
      <JobFamilyFormModal
        open
        item={{ refId: "f-1", code: "ENG", name: "Engineering", intlName: "Eng", isActive: true }}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith("f-1", {
        code: "ENG",
        name: "Engineering",
        intlName: "Eng",
        description: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
