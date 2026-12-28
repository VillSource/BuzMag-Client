// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  JobFamilyInspectPanel,
  JobGradeInspectPanel,
  JobInspectPanel,
} from "@/components/organization/jobs/job-inspect-panels"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

describe("job-inspect-panels", () => {
  afterEach(cleanup)

  it("renders JobInspectPanel details and opens full page", async () => {
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()
    render(
      <JobInspectPanel
        inspectRefId="j-1"
        detail={{
          refId: "j-1",
          code: "SWE",
          name: "Engineer",
          intlName: "Eng",
          isActive: true,
          jobGrade: { refId: "g-1", code: "G5", name: "Grade 5" },
          family: null,
        }}
        onClose={vi.fn()}
        onOpenFullPage={onOpenFullPage}
      />
    )

    expect(screen.getByText("Grade 5 (G5)")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Full page" }))
    expect(onOpenFullPage).toHaveBeenCalledWith("j-1")
  })

  it("renders JobFamilyInspectPanel and JobGradeInspectPanel", () => {
    const { rerender } = render(
      <JobFamilyInspectPanel
        inspectRefId="f-1"
        detail={{ refId: "f-1", code: "ENG", name: "Engineering", intlName: "Eng", isActive: true }}
        onClose={vi.fn()}
        onOpenFullPage={vi.fn()}
      />
    )
    expect(screen.getAllByText("Engineering").length).toBeGreaterThan(0)

    rerender(
      <JobGradeInspectPanel
        inspectRefId="g-1"
        detail={{
          refId: "g-1",
          code: "G5",
          name: "Grade 5",
          intlName: "G5",
          rankOrder: 5,
          isActive: false,
        }}
        onClose={vi.fn()}
        onOpenFullPage={vi.fn()}
      />
    )
    expect(screen.getAllByText("Grade 5").length).toBeGreaterThan(0)
  })
})
