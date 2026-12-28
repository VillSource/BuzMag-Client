// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import type { CategoryIconKey } from "@/lib/workflows/workflow-types"
import {
  ActivityStatusBadge,
  CategoryIcon,
  DefinitionPublishBadge,
  InstanceStatusBadge,
  WorkflowLabelPill,
} from "./workflow-status-badges"

afterEach(() => {
  cleanup()
})

describe("CategoryIcon", () => {
  const keys: CategoryIconKey[] = [
    "globe",
    "git-branch",
    "repeat",
    "clock",
    "terminal",
    "mail",
    "code",
    "database",
    "zap",
    "box",
  ]

  it("renders an svg icon for every supported category icon key", () => {
    const { container } = render(
      <div>
        {keys.map((key) => (
          <CategoryIcon key={key} iconKey={key} className="size-4" />
        ))}
      </div>
    )
    expect(container.querySelectorAll("svg")).toHaveLength(keys.length)
  })
})

describe("DefinitionPublishBadge", () => {
  it("prefers System when isReadonly is true even if published", () => {
    render(<DefinitionPublishBadge isReadonly isPublished />)
    expect(screen.getByText("System")).toBeInTheDocument()
    expect(screen.queryByText("Published")).not.toBeInTheDocument()
  })

  it("renders Published and Draft states", () => {
    const { rerender } = render(<DefinitionPublishBadge isPublished />)
    expect(screen.getByText("Published")).toBeInTheDocument()

    rerender(<DefinitionPublishBadge isPublished={false} />)
    expect(screen.getByText("Draft")).toBeInTheDocument()
  })
})

describe("InstanceStatusBadge", () => {
  it.each([
    { status: "Finished" as const, subStatus: "Faulted" as const, expected: "Faulted" },
    { status: "Finished" as const, subStatus: "Cancelled" as const, expected: "Cancelled" },
    { status: "Running" as const, subStatus: "Suspended" as const, expected: "Suspended" },
    { status: "Running" as const, subStatus: "Pending" as const, expected: "Pending" },
    { status: "Running" as const, subStatus: "Executing" as const, expected: "Running" },
    { status: "Finished" as const, subStatus: "Finished" as const, expected: "Finished" },
  ])(
    "renders $expected for status=$status subStatus=$subStatus",
    ({ status, subStatus, expected }) => {
      render(<InstanceStatusBadge status={status} subStatus={subStatus} />)
      expect(screen.getByText(expected)).toBeInTheDocument()
    }
  )
})

describe("ActivityStatusBadge", () => {
  it.each([
    { status: "Faulted" as const, expected: "Faulted" },
    { status: "Running" as const, expected: "Running" },
    { status: "Canceled" as const, expected: "Canceled" },
    { status: "Pending" as const, expected: "Pending" },
    { status: "Completed" as const, expected: "Completed" },
  ])("renders $expected for $status", ({ status, expected }) => {
    render(<ActivityStatusBadge status={status} />)
    expect(screen.getByText(expected)).toBeInTheDocument()
  })
})

describe("WorkflowLabelPill", () => {
  it("renders label name with accent color styles", () => {
    render(
      <WorkflowLabelPill
        label={{ id: "l1", name: "HR Onboarding", color: "#3b82f6", description: "" }}
      />
    )
    expect(screen.getByText("HR Onboarding")).toBeInTheDocument()
  })
})
