// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import {
  ApprovalAssignmentStatusBadge,
  ApprovalBusinessStatusBadge,
  ApprovalStatusBadge,
} from "@/components/approvals/approval-status-badges"
import i18n from "@/lib/i18n"

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage("en")
})

it("translates known status labels while leaving custom business content intact", async () => {
  await i18n.changeLanguage("th")
  render(
    <>
      <ApprovalStatusBadge status="Running" />
      <ApprovalAssignmentStatusBadge status="Pending" />
      <ApprovalAssignmentStatusBadge status="Escalated" />
      <ApprovalBusinessStatusBadge status="Awaiting CFO" />
    </>
  )
  expect(screen.getByText("กำลังดำเนินการ")).toBeInTheDocument()
  expect(screen.getByText("รอดำเนินการ")).toBeInTheDocument()
  expect(screen.getByText("Escalated")).toBeInTheDocument()
  expect(screen.getByText("Awaiting CFO")).toBeInTheDocument()
})
