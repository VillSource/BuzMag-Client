// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import "@/lib/i18n"
afterEach(cleanup)
import userEvent from "@testing-library/user-event"
import { ApprovalDetailActionsBar } from "./approval-detail-actions-bar"
import type { ApprovalDocumentDetailDto } from "@/api/generated/types/ApprovalDocumentDetailDto"
const mutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
const doc = { documentRefId: "d", title: "Trip", documentNo: "T1" } as ApprovalDocumentDetailDto
const data = {
  documentRefId: "d",
  reviewRefId: "r",
  stageName: "Review",
  stageRefId: "s",
  instructions: null,
  canAct: true,
  canComment: true,
  canWithdraw: true,
  actions: [{ action: "Approve", isCustom: false, metadata: { requireComment: true } }],
}
it("blocks decisions for stale review links", () => {
  render(
    <ApprovalDetailActionsBar
      doc={doc}
      data={data}
      reviewRefId="old"
      refreshing={false}
      onSubmit={mutate}
    />
  )
  expect(screen.queryByText("Approve")).toBeNull()
  expect(screen.queryByText("Add comment")).toBeNull()
  expect(screen.getByText("Withdraw submission")).toBeVisible()
})
it("honors each server permission", () => {
  render(
    <ApprovalDetailActionsBar
      doc={doc}
      data={{ ...data, canAct: false, canWithdraw: false }}
      refreshing={false}
      onSubmit={mutate}
    />
  )
  expect(screen.queryByText("Approve")).toBeNull()
  expect(screen.getByText("Add comment")).toBeVisible()
  expect(screen.queryByText("Withdraw submission")).toBeNull()
})
it("confirms the current review with a required comment", async () => {
  const user = userEvent.setup()
  render(
    <ApprovalDetailActionsBar
      doc={doc}
      data={data}
      reviewRefId="r"
      refreshing={false}
      onSubmit={mutate}
    />
  )
  await user.click(screen.getByText("Approve"))
  const confirm = screen.getByRole("button", { name: "Approve" })
  expect(confirm).toBeDisabled()
  await user.type(screen.getByRole("textbox"), " ok ")
  await user.click(confirm)
  expect(mutate).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: "decision",
      documentRefId: "d",
      reviewRefId: "r",
      action: "Approve",
      comment: "ok",
    }),
    expect.anything()
  )
})
