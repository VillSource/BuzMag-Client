// @vitest-environment jsdom
import userEvent from "@testing-library/user-event"
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import "@/lib/i18n"
afterEach(cleanup)
import { ApprovalActivity } from "./approval-activity"
import { ReviewStages, ReviewedTask } from "./approval-task-detail-sections"
import type { ApprovalLogItemDto } from "@/api/generated/types/ApprovalLogItemDto"
import type { ApprovalStageDetailDto } from "@/api/generated/types/ApprovalStageDetailDto"

it("shows standalone comments in descending order when selected", async () => {
  const user = userEvent.setup()
  const logs = [1, 2].map((id) => ({
    id,
    sequenceNo: String(id),
    actorName: "Sam",
    eventType: "Commented",
    comment: "Note " + id,
  })) as ApprovalLogItemDto[]
  render(<ApprovalActivity logs={logs} />)
  expect(screen.queryByText(/Note /)).toBeNull()
  await user.click(filter("Comment"))
  expect(screen.getAllByText(/Note /).map((el) => el.textContent)).toEqual(["Note 2", "Note 1"])
})
it("shows reviewer decisions, stage instructions and required count", () => {
  const stages = [
    {
      stageRefId: "s",
      stageOrder: 1,
      stageName: "Finance",
      instructions: "Check budget",
      status: "Pending",
      mode: "ParallelAll",
      requiredCount: 2,
      reviews: [{ reviewRefId: "r", reviewerName: "Sam", decision: "Accept" }],
    },
  ] as ApprovalStageDetailDto[]
  render(<ReviewStages stages={stages} />)
  for (const label of ["Check budget", "Sam", "Accept"])
    expect(screen.getByText(label)).toBeVisible()
  expect(screen.getByText(/Required 2/)).toBeVisible()
})

const filter = (name: string) => screen.getByRole("button", { name })

it("groups by day, shows stage context, reverses order and filters decisions with comments", async () => {
  const user = userEvent.setup()
  const logs = [
    {
      id: 1,
      sequenceNo: 1,
      occurredAtUtc: "2026-03-01T12:00:00Z",
      eventType: "Submitted",
      actorName: "May",
    },
    {
      id: 2,
      sequenceNo: 2,
      occurredAtUtc: "2026-03-03T12:00:00Z",
      eventType: "ActionTaken",
      action: "Approve",
      actorName: "Lee",
      stageRefId: "s",
      comment: "Budget confirmed",
    },
    {
      id: 3,
      sequenceNo: 3,
      occurredAtUtc: "2026-03-03T12:01:00Z",
      eventType: "Completed",
      comment: "  ",
    },
  ] as ApprovalLogItemDto[]
  render(<ApprovalActivity logs={logs} stages={[{ stageRefId: "s", stageName: "Finance" }]} />)
  expect(filter("Action")).toHaveAttribute("aria-pressed", "true")
  expect(filter("System")).toHaveAttribute("aria-pressed", "false")
  expect(filter("Comment")).toHaveAttribute("aria-pressed", "false")
  expect(screen.queryByText("Completed")).toBeNull()
  expect(screen.getAllByRole("listitem")).toHaveLength(2)
  await user.click(filter("System"))
  await user.click(filter("Comment"))
  expect(screen.getAllByRole("list")).toHaveLength(2)
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Completed")
  expect(screen.getByText("Finance")).toBeVisible()
  const order = screen.getByRole("button", { name: "Activity order" })
  expect(order).toHaveTextContent("Newest first")
  await user.click(order)
  expect(order).toHaveAttribute("aria-pressed", "true")
  expect(order).toHaveTextContent("Oldest first")
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("May")

  for (const name of ["Action", "System", "Comment"])
    expect(filter(name)).toHaveAttribute("aria-pressed", "true")
  await user.click(filter("Action"))
  expect(screen.getAllByRole("listitem")).toHaveLength(2)
  await user.click(filter("System"))
  expect(screen.getAllByRole("listitem")).toHaveLength(1)
  expect(screen.getByText("Budget confirmed")).toBeVisible()
  expect(screen.getByText("Approve")).toBeVisible()
  await user.click(filter("Comment"))
  expect(screen.queryAllByRole("listitem")).toHaveLength(0)
  await user.click(filter("System"))
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Completed")
  await user.click(filter("Action"))
  await user.click(filter("Comment"))
  expect(screen.getAllByRole("listitem")).toHaveLength(3)
})

it("shows the selected review when a document has several decisions", () => {
  const stages = [
    {
      stageName: "Finance",
      reviews: [
        { reviewRefId: "first", status: "Reviewed", decision: "Reject" },
        {
          reviewRefId: "second",
          status: "Reviewed",
          decision: "Accept",
          comment: "Within budget",
          reviewerName: "Lee",
        },
      ],
    },
  ] as ApprovalStageDetailDto[]
  render(<ReviewedTask stages={stages} reviewRefId="second" />)
  expect(screen.getByText("Accept")).toBeVisible()
  expect(screen.getByText("Within budget")).toBeVisible()
  expect(screen.queryByText("Reject")).toBeNull()
})
