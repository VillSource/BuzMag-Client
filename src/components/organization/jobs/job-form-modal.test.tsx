// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobFormModal } from "@/components/organization/jobs/job-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgJobFamilyOptions: () => ({ options: [{ value: "f-1", label: "Engineering" }] }),
  useOrgJobGradeOptions: () => ({ options: [{ value: "g-1", label: "G5" }] }),
}))

describe("JobFormModal", () => {
  afterEach(cleanup)

  it("disables submit when required fields are empty and submits trimmed update payload", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <JobFormModal
        open
        item={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Create job" })).toBeDisabled()

    rerender(
      <JobFormModal
        open
        item={{
          refId: "j-1",
          code: "SWE",
          name: "Engineer",
          intlName: "Eng",
          isActive: true,
          jobGrade: { refId: "g-1", code: "G5", name: "Grade 5" },
          family: null,
        }}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith("j-1", {
        code: "SWE",
        name: "Engineer",
        intlName: "Eng",
        jobGradeRefId: "g-1",
        familyRefId: null,
        description: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
