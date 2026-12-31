import { describe, expect, it } from "vitest"
import type { ApprovalActionDefinitionDto } from "@/api/generated/types/ApprovalActionDefinitionDto"
import {
  classifyApprovalActionError,
  formatActionDisplayLabel,
  inferActionButtonVariant,
  normalizeEligibleActions,
} from "@/lib/approvals/approval-api-parsers"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"

function makeAction(overrides: Partial<EligibleApprovalAction> = {}): EligibleApprovalAction {
  return {
    key: "doc::approve",
    isCustom: false,
    action: "approve",
    uiMeta: { requireComment: false, allowComment: false },
    rawMetadata: null,
    ...overrides,
  }
}

describe("approval-api-parsers (black-box)", () => {
  describe("normalizeEligibleActions", () => {
    it("returns empty array for undefined or non-array inputs", () => {
      expect(normalizeEligibleActions(undefined)).toEqual([])
      expect(normalizeEligibleActions("bad" as unknown as ApprovalActionDefinitionDto[])).toEqual(
        []
      )
    })

    it("deduplicates trimmed actions", () => {
      expect(
        normalizeEligibleActions(
          [" ", "Send", " Send "].map((action) => ({ action, isCustom: true, metadata: null }))
        )
      ).toMatchObject([{ action: "Send", isCustom: true }])
    })
    it("parses metadata aliases and forces allowComment when requireComment is true", () => {
      const result = normalizeEligibleActions([
        {
          action: "reject",
          isCustom: false,
          metadata: {
            displayName: "Decline Request",
            helpText: "Provide details",
            confirmTitle: "Confirm Decline",
            confirmationMessage: "Are you sure?",
            tone: "danger",
            icon: "x",
            requireReason: true,
            allowReason: false,
            reasonLabel: "Rejection Reason",
            reasonPlaceholder: "Why?",
          },
        },
      ])
      expect(result[0]?.uiMeta).toEqual({
        label: "Decline Request",
        description: "Provide details",
        confirmTitle: "Confirm Decline",
        confirmMessage: "Are you sure?",
        variant: "destructive",
        icon: "x",
        requireComment: true,
        allowComment: true,
        commentLabel: "Rejection Reason",
        commentPlaceholder: "Why?",
      })
    })

    it("maps variant aliases and defaults invalid metadata safely", () => {
      const result = normalizeEligibleActions([
        { action: "a1", isCustom: false, metadata: { variant: "ghost" } },
        { action: "a2", isCustom: false, metadata: { variant: "PRIMARY" } },
        { action: "a3", isCustom: false, metadata: { variant: "secondary" } },
        { action: "a4", isCustom: false, metadata: { variant: "unknown-color" } },
        {
          action: "a5",
          isCustom: false,
          metadata: ["not-a-record"] as unknown as Record<string, unknown>,
        },
      ])
      expect(result.map((r) => r.uiMeta.variant)).toEqual([
        "outline",
        "default",
        "secondary",
        undefined,
        undefined,
      ])
      expect(result[4]?.rawMetadata).toBeNull()
    })
  })

  describe("formatActionDisplayLabel", () => {
    it("prefers metadata label when present", () => {
      expect(
        formatActionDisplayLabel(
          makeAction({
            action: "approve_now",
            uiMeta: { label: "Approve Invoice", requireComment: false, allowComment: false },
          })
        )
      ).toBe("Approve Invoice")
    })

    it("humanizes snake_case and kebab-case action identifiers", () => {
      expect(formatActionDisplayLabel(makeAction({ action: "send_for-review" }))).toBe(
        "Send For Review"
      )
      expect(formatActionDisplayLabel(makeAction({ action: "approve" }))).toBe("Approve")
    })
  })

  describe("inferActionButtonVariant", () => {
    it("prefers explicit uiMeta.variant over keyword inference", () => {
      expect(
        inferActionButtonVariant(
          makeAction({
            action: "reject",
            uiMeta: { variant: "secondary", requireComment: false, allowComment: false },
          })
        )
      ).toBe("secondary")
    })

    it("infers destructive, default, outline, and secondary variants case-insensitively", () => {
      expect(inferActionButtonVariant(makeAction({ action: "REJECT_ITEM" }))).toBe("destructive")
      expect(inferActionButtonVariant(makeAction({ action: "deny" }))).toBe("destructive")
      expect(inferActionButtonVariant(makeAction({ action: "Decline" }))).toBe("destructive")
      expect(inferActionButtonVariant(makeAction({ action: "approve_doc" }))).toBe("default")
      expect(inferActionButtonVariant(makeAction({ action: "accept" }))).toBe("default")
      expect(inferActionButtonVariant(makeAction({ action: "confirm" }))).toBe("default")
      expect(inferActionButtonVariant(makeAction({ action: "return_to_sender" }))).toBe("outline")
      expect(inferActionButtonVariant(makeAction({ action: "revise" }))).toBe("outline")
      expect(inferActionButtonVariant(makeAction({ action: "cancel" }))).toBe("outline")
      expect(inferActionButtonVariant(makeAction({ action: "escalate" }))).toBe("secondary")
    })
  })

  describe("classifyApprovalActionError", () => {
    it("classifies 400 validation errors with detail/title/message or default copy", () => {
      expect(classifyApprovalActionError({ status: 400, detail: "Comment required" })).toEqual({
        kind: "validation",
        status: 400,
        message: "Comment required",
      })
      expect(classifyApprovalActionError({ statusCode: 400 })).toEqual({
        kind: "validation",
        status: 400,
        message: "The request was rejected due to invalid input.",
      })
    })

    it("classifies 401 and 403 including nested response.status", () => {
      expect(classifyApprovalActionError({ response: { status: 401 } })).toMatchObject({
        kind: "unauthorized",
        status: 401,
      })
      expect(classifyApprovalActionError({ status: 403 })).toMatchObject({
        kind: "forbidden",
        status: 403,
      })
    })

    it("classifies TypeError and timeout messages as network errors", () => {
      expect(classifyApprovalActionError(new TypeError("Failed to fetch"))).toMatchObject({
        kind: "network",
      })
      expect(classifyApprovalActionError({ error: { title: "Gateway Timeout" } })).toMatchObject({
        kind: "network",
      })
    })

    it("falls back to unknown error kind with extracted message or fallback", () => {
      expect(classifyApprovalActionError(new Error("Boom"))).toEqual({
        kind: "unknown",
        status: undefined,
        message: "Boom",
      })
      expect(classifyApprovalActionError({ status: 500 }, "Custom fallback")).toEqual({
        kind: "unknown",
        status: 500,
        message: "Custom fallback",
      })
      expect(classifyApprovalActionError(null, "Fallback")).toEqual({
        kind: "unknown",
        status: undefined,
        message: "Fallback",
      })
    })
  })

  describe("defect audit (black-box)", () => {
    it("does not style 'disapprove' as a primary 'approve' button", () => {
      expect(inferActionButtonVariant(makeAction({ action: "disapprove" }))).not.toBe("default")
    })

    it("humanizes camelCase action identifiers with spaces", () => {
      expect(formatActionDisplayLabel(makeAction({ action: "submitForReview" }))).toBe(
        "Submit For Review"
      )
    })
  })
})
