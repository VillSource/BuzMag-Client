// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  OrgDetailSkeleton,
  OrgListSkeleton,
  OrgNodeListSkeleton,
} from "@/components/organization/shared/org-skeletons"

describe("OrgSkeletons", () => {
  afterEach(cleanup)

  it("renders OrgListSkeleton with polite status role", () => {
    render(<OrgListSkeleton rows={3} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toHaveAttribute(
      "aria-live",
      "polite"
    )
  })

  it("renders OrgDetailSkeleton with and without actions and tabs", () => {
    const { rerender } = render(<OrgDetailSkeleton tabs={2} rows={4} showActions />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<OrgDetailSkeleton tabs={0} rows={2} showActions={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()
  })

  it("renders OrgNodeListSkeleton without throwing on default rows", () => {
    const { container } = render(<OrgNodeListSkeleton />)
    expect(container.firstChild).not.toBeNull()
  })
})
