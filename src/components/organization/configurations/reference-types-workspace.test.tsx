// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ReferenceTypesWorkspace } from "@/components/organization/configurations/reference-types-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/configurations/reference-types-panels", () => ({
  FunctionTypesPanel: () => <div data-testid="functions-panel" />,
  JobLevelCategoriesPanel: () => <div data-testid="categories-panel" />,
  DocumentTypesPanel: () => <div data-testid="documents-panel" />,
  DelegationTypesPanel: () => <div data-testid="delegations-panel" />,
}))

describe("ReferenceTypesWorkspace", () => {
  afterEach(cleanup)

  it("renders initial tab and switches between all four reference tabs", async () => {
    const user = userEvent.setup()
    render(<ReferenceTypesWorkspace initialTab="categories" />)

    expect(screen.getByRole("heading", { name: "Reference Types" })).toBeInTheDocument()
    expect(screen.getByTestId("categories-panel")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Document Types" }))
    expect(screen.getByTestId("documents-panel")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Delegation Types" }))
    expect(screen.getByTestId("delegations-panel")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Function Types" }))
    expect(screen.getByTestId("functions-panel")).toBeInTheDocument()
  })
})
