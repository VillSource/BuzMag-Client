// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import "@/lib/i18n"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, it } from "vitest"
import { ApprovalDocumentData } from "./approval-document-snapshot-card"

afterEach(cleanup)

it("keeps document and result fields separate and collapsed until requested", async () => {
  const user = userEvent.setup()
  render(
    <ApprovalDocumentData
      payload={{ request_status: "custom", code: "00123", sentAt: "2026-10-01T12:00:00Z" }}
      result={{ outcome: "accepted" }}
    />
  )
  const trigger = screen.getByRole("button", { name: "Document data" })
  expect(trigger).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByText("request_status")).toBeNull()
  await user.click(trigger)
  for (const value of ["request_status", "custom", "00123", "2026-10-01T12:00:00Z"])
    expect(screen.getByText(value)).toBeVisible()
  expect(screen.queryByText("accepted")).toBeNull()
  await user.click(screen.getByRole("button", { name: "Result details" }))
  expect(screen.getByText("accepted")).toBeVisible()
  await user.click(trigger)
  expect(screen.queryByText("custom")).toBeNull()
})

it("preserves objects and falsey values in mixed arrays", async () => {
  const user = userEvent.setup()
  render(
    <ApprovalDocumentData
      payload={[0, false, null, "", { items: [{ name: "Sample" }] }]}
      result={null}
    />
  )
  await user.click(screen.getByRole("button", { name: "Document data" }))
  for (const value of ["0", "false", "null", '""']) expect(screen.getByText(value)).toBeVisible()
  expect(screen.queryByText("Sample")).toBeNull()
  await user.click(screen.getByRole("button", { name: "Item 5" }))
  await user.click(screen.getByRole("button", { name: "items" }))
  await user.click(screen.getByRole("button", { name: "Item 1" }))
  expect(screen.getByText("Sample")).toBeVisible()
})

it("allows long lists to be opened in batches", async () => {
  const user = userEvent.setup()
  render(<ApprovalDocumentData payload={Array.from({ length: 30 }, (_, i) => i)} result={null} />)
  await user.click(screen.getByRole("button", { name: "Document data" }))
  expect(screen.queryByText("Item 30")).toBeNull()
  await user.click(screen.getByRole("button", { name: "Show more" }))
  expect(screen.getByText("Item 30")).toBeVisible()
})

it.each([false, 0, "plain string", [], {}])(
  "shows root JSON values safely, case %#",
  async (value) => {
    const user = userEvent.setup()
    render(<ApprovalDocumentData payload={null} result={value} />)
    expect(screen.queryByRole("button", { name: "Document data" })).toBeNull()
    await user.click(screen.getByRole("button", { name: "Result details" }))
    expect(screen.getByText(JSON.stringify(value))).toBeVisible()
  }
)

it("avoids an empty panel for absent data", () => {
  const { container } = render(<ApprovalDocumentData payload={null} result={undefined} />)
  expect(container).toBeEmptyDOMElement()
})
