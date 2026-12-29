import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { formatEnumLabel } from "@/lib/people/time-attendance-helpers"

export const LEAVE_ACCRUAL_TYPE_OPTIONS = [
  { value: "UPFRONT_YEARLY", label: "Upfront Yearly" },
  { value: "MONTHLY_PRORATED", label: "Monthly Prorated" },
  { value: "EARNED_BY_EVENT", label: "Earned by Event" },
] as const

export const LEAVE_PORTION_OPTIONS = [
  { value: "FULL_DAY", label: "Full Day" },
  { value: "FIRST_HALF", label: "First Half" },
  { value: "SECOND_HALF", label: "Second Half" },
  { value: "HOURS", label: "Hours" },
] as const

export function getAllowedLeavePortions(
  selectedLeaveType: LeaveTypeDto | null
): readonly { readonly value: string; readonly label: string }[] {
  if (!selectedLeaveType) {
    return LEAVE_PORTION_OPTIONS
  }
  const { allowFullDay, allowHalfDay, allowHour } = selectedLeaveType
  if (
    [allowFullDay, allowHalfDay, allowHour].every((flag) => flag === null || flag === undefined)
  ) {
    return LEAVE_PORTION_OPTIONS
  }
  return LEAVE_PORTION_OPTIONS.filter((opt) => {
    if (opt.value === "FULL_DAY") return allowFullDay
    if (opt.value === "HOURS") return allowHour
    return allowHalfDay
  })
}

export const LEAVE_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "APPROVED", label: "Approved" },
  { value: "RETURNED", label: "Returned" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
] as const

export const LEAVE_TRIGGER_KEY_OPTIONS = [
  { value: "Leave.RequestSubmitted", label: "Leave.RequestSubmitted" },
] as const

export function formatLeaveStatusLabel(status: string): string {
  return LEAVE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? formatEnumLabel(status)
}

export function formatLeavePortionLabel(portion: string): string {
  return LEAVE_PORTION_OPTIONS.find((o) => o.value === portion)?.label ?? formatEnumLabel(portion)
}

export function formatLeaveAccrualLabel(accrualType: string): string {
  return (
    LEAVE_ACCRUAL_TYPE_OPTIONS.find((o) => o.value === accrualType)?.label ??
    formatEnumLabel(accrualType)
  )
}

export function getLeaveStatusClassName(status: string): string {
  switch (status) {
    case "DRAFT":
      return "border-border bg-muted text-muted-foreground"
    case "SUBMITTED":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
    case "APPROVED":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    case "RETURNED":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
    case "REJECTED":
      return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
    case "CANCELLED":
      return "border-border bg-muted/60 text-muted-foreground line-through"
    default:
      return "border-border bg-muted text-muted-foreground"
  }
}

export function formatLeaveUnits(
  units: number | string | null | undefined,
  unitType?: string | null
): string {
  const num = Number(units ?? 0)
  let formatted = "0"
  if (Number.isFinite(num)) {
    formatted = Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)))
  }
  if (!unitType) {
    return formatted
  }
  const lower = unitType.toLowerCase()
  if (lower.includes("hour")) {
    return `${formatted} hr${num === 1 ? "" : "s"}`
  }
  return `${formatted} day${num === 1 ? "" : "s"}`
}
