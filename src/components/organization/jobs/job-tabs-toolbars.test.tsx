// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobCatalogToolbar, JobsToolbar } from "@/components/organization/jobs/job-tabs-toolbars"

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgJobFamilyOptions: () => ({ options: [{ value: "f-1", label: "Eng" }] }),
  useOrgJobGradeOptions: () => ({ options: [{ value: "g-1", label: "G5" }] }),
}))

describe("job-tabs-toolbars", () => {
  afterEach(cleanup)

  it("renders JobsToolbar and triggers add job callback", async () => {
    const user = userEvent.setup()
    const onOpenCreate = vi.fn()
    render(
      <JobsToolbar
        filters={{
          pageNumber: 1,
          pageSize: 10,
          keyword: "",
          familyRefId: "all",
          jobGradeRefId: "all",
          statusFilter: "all",
        }}
        onPatch={vi.fn()}
        onOpenCreate={onOpenCreate}
      />
    )
    await user.click(screen.getByRole("button", { name: "Add job" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })

  it("renders JobCatalogToolbar and triggers search and add callbacks", async () => {
    const user = userEvent.setup()
    const onPatch = vi.fn()
    const onOpenCreate = vi.fn()
    render(
      <JobCatalogToolbar
        placeholder="Search grades..."
        addLabel="Add grade"
        filters={{ pageNumber: 1, pageSize: 10, keyword: "", statusFilter: "all" }}
        onPatch={onPatch}
        onOpenCreate={onOpenCreate}
      />
    )
    await user.type(screen.getByPlaceholderText("Search grades..."), "g")
    expect(onPatch).toHaveBeenCalledWith({ keyword: "g", pageNumber: 1 })
    await user.click(screen.getByRole("button", { name: "Add grade" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })
})
