// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobArchitectureWorkspace } from "@/components/organization/jobs/job-architecture-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/jobs/jobs-tab", () => ({
  JobsTab: () => <div data-testid="jobs-tab" />,
}))
vi.mock("@/components/organization/jobs/job-families-tab", () => ({
  JobFamiliesTab: () => <div data-testid="families-tab" />,
}))
vi.mock("@/components/organization/jobs/job-grades-tab", () => ({
  JobGradesTab: () => <div data-testid="grades-tab" />,
}))

describe("JobArchitectureWorkspace", () => {
  afterEach(cleanup)

  it("switches between jobs, families, and grades tabs", async () => {
    const user = userEvent.setup()
    render(<JobArchitectureWorkspace initialTab="jobs" />)

    expect(screen.getByTestId("jobs-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Job Families" }))
    expect(screen.getByTestId("families-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Job Grades" }))
    expect(screen.getByTestId("grades-tab")).toBeInTheDocument()
  })
})
