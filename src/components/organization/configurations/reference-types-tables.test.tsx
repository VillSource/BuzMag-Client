// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  DelegationTypesTable,
  DocumentTypesTable,
  FunctionTypesTable,
  JobLevelCategoriesTable,
} from "@/components/organization/configurations/reference-types-tables"

describe("reference-types-tables", () => {
  afterEach(cleanup)

  it("renders FunctionTypesTable direct/indirect and allocation badges", () => {
    render(
      <FunctionTypesTable
        items={[
          {
            key: "OPS",
            displayName: "Operations",
            financialStatementLine: "COGS",
            isDirectOperatingCost: true,
            requiresPeriodEndAllocation: true,
          },
          {
            key: "ADMIN",
            displayName: "Admin",
            financialStatementLine: "G&A",
            isDirectOperatingCost: false,
            requiresPeriodEndAllocation: false,
          },
        ]}
      />
    )

    expect(screen.getAllByText("Operations").length).toBeGreaterThan(0)
    expect(screen.getByText("Direct")).toBeInTheDocument()
    expect(screen.getByText("Required")).toBeInTheDocument()
    expect(screen.getByText("Not required")).toBeInTheDocument()
  })

  it("sorts JobLevelCategoriesTable ascending by sortOrder", () => {
    render(
      <JobLevelCategoriesTable
        items={[
          { key: "EXEC", displayName: "Executive", sortOrder: 10 },
          { key: "ENTRY", displayName: "Entry Level", sortOrder: 1 },
        ]}
      />
    )

    const rows = screen.getAllByRole("row")
    expect(rows[1]).toHaveTextContent("Entry Level")
    expect(rows[2]).toHaveTextContent("Executive")
  })

  it("renders DocumentTypesTable with em-dash fallback for empty description", () => {
    render(
      <DocumentTypesTable
        items={[{ code: "SO", name: "Sales Order", moduleName: "Sales", description: "" }]}
      />
    )

    expect(screen.getAllByText("Sales Order").length).toBeGreaterThan(0)
    expect(screen.getByText("—")).toBeInTheDocument()
  })

  it("renders DelegationTypesTable doc-scoped vs general badges", () => {
    render(
      <DelegationTypesTable
        items={[
          { key: "DOC", displayName: "Doc Approval", requiresDocScope: true },
          { key: "GEN", displayName: "General", requiresDocScope: false },
        ]}
      />
    )

    expect(screen.getByText("Document-scoped")).toBeInTheDocument()
    expect(screen.getByText("General authority")).toBeInTheDocument()
  })
})
