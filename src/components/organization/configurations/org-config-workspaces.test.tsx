// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  JobFamiliesWorkspace,
  JobGradesWorkspace,
  JobsWorkspace,
  UnitTypesWorkspace,
} from "@/components/organization/configurations/org-config-workspaces"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/units/unit-types-tab", () => ({
  UnitTypesTab: () => <div data-testid="unit-types-tab" />,
}))
vi.mock("@/components/organization/jobs/job-families-tab", () => ({
  JobFamiliesTab: () => <div data-testid="job-families-tab" />,
}))
vi.mock("@/components/organization/jobs/job-grades-tab", () => ({
  JobGradesTab: () => <div data-testid="job-grades-tab" />,
}))
vi.mock("@/components/organization/jobs/jobs-tab", () => ({
  JobsTab: () => <div data-testid="jobs-tab" />,
}))

describe("org-config-workspaces", () => {
  afterEach(cleanup)

  it("renders UnitTypesWorkspace header and tab", () => {
    render(<UnitTypesWorkspace />)
    expect(screen.getByRole("heading", { name: "Unit Types" })).toBeInTheDocument()
    expect(screen.getByTestId("unit-types-tab")).toBeInTheDocument()
  })

  it("renders JobFamiliesWorkspace header and tab", () => {
    render(<JobFamiliesWorkspace />)
    expect(screen.getByRole("heading", { name: "Job Families" })).toBeInTheDocument()
    expect(screen.getByTestId("job-families-tab")).toBeInTheDocument()
  })

  it("renders JobGradesWorkspace header and tab", () => {
    render(<JobGradesWorkspace />)
    expect(screen.getByRole("heading", { name: "Job Grades" })).toBeInTheDocument()
    expect(screen.getByTestId("job-grades-tab")).toBeInTheDocument()
  })

  it("renders JobsWorkspace header and tab", () => {
    render(<JobsWorkspace />)
    expect(screen.getByRole("heading", { name: "Jobs" })).toBeInTheDocument()
    expect(screen.getByTestId("jobs-tab")).toBeInTheDocument()
  })
})
