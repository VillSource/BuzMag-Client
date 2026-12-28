// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { ApprovalDocumentSnapshotCard } from "@/components/approvals/approval-document-snapshot-card"

describe("ApprovalDocumentSnapshotCard", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders empty message when snapshot is null, undefined, or blank", () => {
    const { rerender } = render(<ApprovalDocumentSnapshotCard documentSnapshot={null} />)
    expect(
      screen.getByText("No additional document snapshot fields were attached to this task.")
    ).toBeInTheDocument()

    rerender(<ApprovalDocumentSnapshotCard documentSnapshot={undefined} />)
    expect(
      screen.getByText("No additional document snapshot fields were attached to this task.")
    ).toBeInTheDocument()

    rerender(<ApprovalDocumentSnapshotCard documentSnapshot="   " />)
    expect(
      screen.getByText("No additional document snapshot fields were attached to this task.")
    ).toBeInTheDocument()

    rerender(<ApprovalDocumentSnapshotCard documentSnapshot="{}" />)
    expect(
      screen.getByText("No additional document snapshot fields were attached to this task.")
    ).toBeInTheDocument()
  })

  it("renders warning banner for malformed JSON or non-object JSON", () => {
    const { rerender } = render(<ApprovalDocumentSnapshotCard documentSnapshot="{invalid" />)
    expect(
      screen.getByText(/The attached document snapshot could not be parsed/i)
    ).toBeInTheDocument()

    rerender(<ApprovalDocumentSnapshotCard documentSnapshot="[1, 2, 3]" />)
    expect(
      screen.getByText(/The attached document snapshot could not be parsed/i)
    ).toBeInTheDocument()

    rerender(<ApprovalDocumentSnapshotCard documentSnapshot='"just a string"' />)
    expect(
      screen.getByText(/The attached document snapshot could not be parsed/i)
    ).toBeInTheDocument()
  })

  it("renders formatted scalar, boolean, date, array, and badge fields while ignoring empty values", () => {
    const snapshot = JSON.stringify({
      totalAmount: 12500,
      isUrgent: true,
      hasAttachment: false,
      dueDate: "2026-04-30",
      paymentStatus: "Pending",
      tags: ["Hardware", "Q2", ""],
      vendor_name: "Acme Corp",
      blankField: "   ",
      nullField: null,
      nestedObject: { ignored: true },
    })

    render(<ApprovalDocumentSnapshotCard documentSnapshot={snapshot} />)

    expect(screen.getByText("Document Summary")).toBeInTheDocument()
    expect(screen.getByText("Total Amount")).toBeInTheDocument()
    expect(screen.getByText((12500).toLocaleString())).toBeInTheDocument()
    expect(screen.getByText("Is Urgent")).toBeInTheDocument()
    expect(screen.getByText("Yes")).toBeInTheDocument()
    expect(screen.getByText("Has Attachment")).toBeInTheDocument()
    expect(screen.getByText("No")).toBeInTheDocument()
    expect(screen.getByText("Due Date")).toBeInTheDocument()
    expect(screen.getByText("2026-04-30")).toBeInTheDocument()
    expect(screen.getByText("Payment Status")).toBeInTheDocument()
    expect(screen.getByText("Pending")).toBeInTheDocument()
    expect(screen.getByText("Tags")).toBeInTheDocument()
    expect(screen.getByText("Hardware, Q2")).toBeInTheDocument()
    expect(screen.getByText("Vendor name")).toBeInTheDocument()
    expect(screen.getByText("Acme Corp")).toBeInTheDocument()
    expect(screen.queryByText("Blank Field")).not.toBeInTheDocument()
    expect(screen.queryByText("Null Field")).not.toBeInTheDocument()
    expect(screen.queryByText("Nested Object")).not.toBeInTheDocument()
  })
})
