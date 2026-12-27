import type { WorkflowTaskDtoExecutionStatusEnumKey } from "@/api/generated/types/WorkflowTaskDto"

export type ApprovalTaskStatusFilter = "all" | WorkflowTaskDtoExecutionStatusEnumKey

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
  eventName: string
  action: string
  assignmentRefId: string | null
  uiMeta: ApprovalActionMetadata
  rawMetadata: Record<string, unknown> | null
}

export interface ParsedSnapshotField {
  key: string
  label: string
  value: string
  kind: "text" | "date" | "number" | "boolean" | "badge"
}

export interface ParsedDocumentSnapshot {
  fields: ParsedSnapshotField[]
  isMalformed: boolean
  hasData: boolean
}

export type ApprovalErrorKind = "validation" | "unauthorized" | "forbidden" | "network" | "unknown"

export interface ClassifiedApprovalError {
  kind: ApprovalErrorKind
  status?: number
  message: string
}
