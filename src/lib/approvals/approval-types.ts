import type { ApprovalInboxHistoryItemDto } from "@/api/generated/types/ApprovalInboxHistoryItemDto"
export { approvalDocumentStatus } from "@/api/generated/types/ApprovalDocumentStatus"
import type { ApprovalDocumentStatusKey } from "@/api/generated/types/ApprovalDocumentStatus"
import type { ApprovalSubmissionScopeKey } from "@/api/generated/types/ApprovalSubmissionScope"
import type { ApprovalDocumentSummaryDto } from "@/api/generated/types/ApprovalDocumentSummaryDto"
import type { ApprovalInboxItemDto } from "@/api/generated/types/ApprovalInboxItemDto"

export type ApprovalRow =
  | ApprovalDocumentSummaryDto
  | ApprovalInboxItemDto
  | ApprovalInboxHistoryItemDto
export interface ApprovalFilters {
  view: "history" | "inbox" | "mine" | "forMe"
  scope: ApprovalSubmissionScopeKey
  status?: ApprovalDocumentStatusKey
  keyword: string
  source: string
  documentType: string
  overdue: boolean
  page: number
  size: number
}

export type ApprovalActionVariant = "default" | "destructive" | "outline" | "secondary"

export interface ApprovalQueryScope {
  tenantId: string
  userId: string
}

export interface ApprovalActionMetadata {
  label?: string
  description?: string
  confirmTitle?: string
  confirmMessage?: string
  variant?: ApprovalActionVariant
  icon?: string
  requireComment: boolean
  allowComment: boolean
  commentLabel?: string
  commentPlaceholder?: string
}

export interface EligibleApprovalAction {
  key: string
  isCustom: boolean
  action: string
  uiMeta: ApprovalActionMetadata
  rawMetadata: Record<string, unknown> | null
}

export type ApprovalErrorKind = "validation" | "unauthorized" | "forbidden" | "network" | "unknown"

export interface ClassifiedApprovalError {
  kind: ApprovalErrorKind
  status?: number
  message: string
}

export const approvalListIds = {
  inbox: "awaiting",
  history: "reviewed",
  mine: "my-tasks",
  forMe: "submitted-for-me",
} as const
export type ApprovalListId = (typeof approvalListIds)[ApprovalFilters["view"]]
export const approvalListTitles: Record<ApprovalListId, string> = {
  awaiting: "approvals.awaitingTitle",
  reviewed: "review.historyTitle",
  "my-tasks": "review.submissions",
  "submitted-for-me": "review.forMe",
}

export function isApprovalListId(value: unknown): value is ApprovalListId {
  return Object.values(approvalListIds).some((id) => id === value)
}
