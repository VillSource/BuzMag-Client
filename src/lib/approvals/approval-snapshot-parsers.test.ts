import { describe, expect, it } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import {
  formatApprovalTimestamp,
  getTaskDocumentReference,
  getTaskRowKey,
  isSafeInternalSourceUrl,
  isTaskActionable,
  parseDocumentSnapshot,
  parseOpenReviewCount,
} from "@/lib/approvals/approval-snapshot-parsers"

function makeTask(overrides: Partial<WorkflowTaskDto> = {}): WorkflowTaskDto {
  return {
    taskRefId: "task-1",
    documentId: "doc-1",
    executionStatus: "Running",
    assignmentStatus: "Pending",
    ...overrides,
  } as WorkflowTaskDto
}

describe("approval-snapshot-parsers (black-box)", () => {
  describe("formatApprovalTimestamp", () => {
    it("returns em dash for nullish, empty, or invalid dates", () => {
      expect(formatApprovalTimestamp(null)).toBe("—")
      expect(formatApprovalTimestamp(undefined)).toBe("—")
      expect(formatApprovalTimestamp("")).toBe("—")
      expect(formatApprovalTimestamp("not-a-date")).toBe("—")
    })

    it("formats valid ISO timestamps into a non-empty locale string", () => {
      const formatted = formatApprovalTimestamp("2026-05-15T14:30:00Z")
      expect(formatted).not.toBe("—")
      expect(formatted.length).toBeGreaterThan(4)
    })
  })

  describe("parseDocumentSnapshot", () => {
    it("returns empty non-malformed result for null, undefined, or whitespace", () => {
      expect(parseDocumentSnapshot(null)).toEqual({
        fields: [],
        isMalformed: false,
        hasData: false,
      })
      expect(parseDocumentSnapshot(undefined)).toEqual({
        fields: [],
        isMalformed: false,
        hasData: false,
      })
      expect(parseDocumentSnapshot("   ")).toEqual({
        fields: [],
        isMalformed: false,
        hasData: false,
      })
    })

    it("marks invalid JSON or non-object JSON values as malformed", () => {
      expect(parseDocumentSnapshot("{bad json")).toEqual({
        fields: [],
        isMalformed: true,
        hasData: false,
      })
      expect(parseDocumentSnapshot("[1,2,3]")).toEqual({
        fields: [],
        isMalformed: true,
        hasData: false,
      })
      expect(parseDocumentSnapshot('"hello"')).toEqual({
        fields: [],
        isMalformed: true,
        hasData: false,
      })
      expect(parseDocumentSnapshot("null")).toEqual({
        fields: [],
        isMalformed: true,
        hasData: false,
      })
    })

    it("formats booleans, finite numbers, dates, datetimes, status badges, strings, and arrays", () => {
      const snapshot = JSON.stringify({
        isUrgent: true,
        isDraft: false,
        totalAmount: 1500,
        startDate: "2026-06-01",
        submittedAt: "2026-06-01T12:00:00Z",
        approval_status: "Pending",
        departmentName: "  Finance  ",
        tags: ["vip", 42, "  ", null, {}],
        blank: "   ",
        nested: { skip: true },
        emptyArr: [null, "  "],
      })

      const parsed = parseDocumentSnapshot(snapshot)
      expect(parsed.isMalformed).toBe(false)
      expect(parsed.hasData).toBe(true)
      expect(parsed.fields).toHaveLength(8)

      expect(parsed.fields.find((f) => f.key === "isUrgent")).toEqual({
        key: "isUrgent",
        label: "Is Urgent",
        value: "Yes",
        kind: "boolean",
      })
      expect(parsed.fields.find((f) => f.key === "isDraft")?.value).toBe("No")
      expect(parsed.fields.find((f) => f.key === "totalAmount")).toMatchObject({
        label: "Total Amount",
        kind: "number",
      })
      expect(parsed.fields.find((f) => f.key === "startDate")).toEqual({
        key: "startDate",
        label: "Start Date",
        value: "2026-06-01",
        kind: "date",
      })
      expect(parsed.fields.find((f) => f.key === "submittedAt")?.kind).toBe("date")
      expect(parsed.fields.find((f) => f.key === "approval_status")).toEqual({
        key: "approval_status",
        label: "Approval status",
        value: "Pending",
        kind: "badge",
      })
      expect(parsed.fields.find((f) => f.key === "departmentName")).toEqual({
        key: "departmentName",
        label: "Department Name",
        value: "Finance",
        kind: "text",
      })
      expect(parsed.fields.find((f) => f.key === "tags")).toEqual({
        key: "tags",
        label: "Tags",
        value: "vip, 42",
        kind: "text",
      })
    })
  })

  describe("getTaskRowKey", () => {
    it("prefers assignmentRefId and falls back to taskRefId", () => {
      expect(getTaskRowKey(makeTask({ assignmentRefId: "assign-1", taskRefId: "task-1" }))).toBe(
        "assign-1"
      )
      expect(getTaskRowKey(makeTask({ assignmentRefId: null, taskRefId: "task-1" }))).toBe("task-1")
    })
  })

  describe("isTaskActionable", () => {
    it("returns true only when execution is Starting/Running and assignment is Pending or unset", () => {
      expect(
        isTaskActionable(makeTask({ executionStatus: "Running", assignmentStatus: "Pending" }))
      ).toBe(true)
      expect(
        isTaskActionable(makeTask({ executionStatus: "Starting", assignmentStatus: undefined }))
      ).toBe(true)
      expect(
        isTaskActionable(makeTask({ executionStatus: "Running", assignmentStatus: "Approved" }))
      ).toBe(false)
      expect(
        isTaskActionable(makeTask({ executionStatus: "Completed", assignmentStatus: "Pending" }))
      ).toBe(false)
      expect(
        isTaskActionable(makeTask({ executionStatus: "Cancelled", assignmentStatus: undefined }))
      ).toBe(false)
    })
  })

  describe("parseOpenReviewCount", () => {
    it("returns positive finite numbers and 0 otherwise", () => {
      expect(parseOpenReviewCount(5)).toBe(5)
      expect(parseOpenReviewCount("12")).toBe(12)
      expect(parseOpenReviewCount(0)).toBe(0)
      expect(parseOpenReviewCount(-4)).toBe(0)
      expect(parseOpenReviewCount("abc")).toBe(0)
      expect(parseOpenReviewCount(Number.POSITIVE_INFINITY)).toBe(0)
      expect(parseOpenReviewCount(Number.NaN)).toBe(0)
    })
  })

  describe("getTaskDocumentReference", () => {
    it("prefers trimmed documentNumber over documentId", () => {
      expect(getTaskDocumentReference(makeTask({ documentNumber: "  INV-100  " }))).toBe("INV-100")
      expect(
        getTaskDocumentReference(makeTask({ documentNumber: "   ", documentId: "doc-9" }))
      ).toBe("doc-9")
    })
  })

  describe("isSafeInternalSourceUrl", () => {
    it("accepts single-slash internal paths and rejects protocol-relative or external URLs", () => {
      expect(isSafeInternalSourceUrl("/approvals/123")).toBe(true)
      expect(isSafeInternalSourceUrl("/")).toBe(true)
      expect(isSafeInternalSourceUrl("//evil.com/path")).toBe(false)
      expect(isSafeInternalSourceUrl("https://evil.com")).toBe(false)
      expect(isSafeInternalSourceUrl("javascript:alert(1)")).toBe(false)
      expect(isSafeInternalSourceUrl("approvals/123")).toBe(false)
      expect(isSafeInternalSourceUrl("")).toBe(false)
      expect(isSafeInternalSourceUrl(null)).toBe(false)
      expect(isSafeInternalSourceUrl(undefined)).toBe(false)
    })
  })

  describe("defect audit (black-box)", () => {
    it("rejects backslash-prefixed open-redirect source URLs", () => {
      expect(isSafeInternalSourceUrl("/\\evil.com")).toBe(false)
    })

    it("truncates fractional open review counts to an integer", () => {
      expect(parseOpenReviewCount(2.9)).toBe(2)
    })

    it("treats whitespace-only assignmentStatus as Pending/actionable when execution is Running", () => {
      expect(
        isTaskActionable(makeTask({ executionStatus: "Running", assignmentStatus: "   " }))
      ).toBe(true)
    })
  })
})
