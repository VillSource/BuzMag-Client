import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import i18n from "@/lib/i18n"
import { formatEnumLabel } from "@/lib/people/time-attendance-helpers"

export const LEAVE_ACCRUAL_TYPE_OPTIONS = [
  {
    value: "UPFRONT_YEARLY",
    get label() {
      return i18n.t("peopleUi.leaveSetup.enums.accrualType.UPFRONT_YEARLY")
    },
  },
  {
    value: "MONTHLY_PRORATED",
    get label() {
      return i18n.t("peopleUi.leaveSetup.enums.accrualType.MONTHLY_PRORATED")
    },
  },
  {
    value: "EARNED_BY_EVENT",
    get label() {
      return i18n.t("peopleUi.leaveSetup.enums.accrualType.EARNED_BY_EVENT")
    },
  },
] as const

export const LEAVE_PORTION_OPTIONS = [
  {
    value: "FULL_DAY",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.portion.FULL_DAY")
    },
  },
  {
    value: "FIRST_HALF",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.portion.FIRST_HALF")
    },
  },
  {
    value: "SECOND_HALF",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.portion.SECOND_HALF")
    },
  },
  {
    value: "HOURS",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.portion.HOURS")
    },
  },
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
  {
    value: "DRAFT",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.DRAFT")
    },
  },
  {
    value: "SUBMITTED",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.SUBMITTED")
    },
  },
  {
    value: "APPROVED",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.APPROVED")
    },
  },
  {
    value: "RETURNED",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.RETURNED")
    },
  },
  {
    value: "REJECTED",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.REJECTED")
    },
  },
  {
    value: "CANCELLED",
    get label() {
      return i18n.t("peopleUi.leaveRequests.enums.status.CANCELLED")
    },
  },
] as const

export const LEAVE_TRIGGER_KEY_OPTIONS = [
  { value: "Leave.RequestSubmitted", label: "Leave.RequestSubmitted" },
] as const

export function formatLeaveStatusLabel(status: string): string {
  const key = `peopleUi.leaveRequests.enums.status.${status}`
  if (i18n.exists(key)) return i18n.t(key)
  return formatEnumLabel(status)
}

export function formatLeavePortionLabel(portion: string): string {
  const key = `peopleUi.leaveRequests.enums.portion.${portion}`
  if (i18n.exists(key)) return i18n.t(key)
  return formatEnumLabel(portion)
}

export function formatLeaveAccrualLabel(accrualType: string): string {
  const key = `peopleUi.leaveSetup.enums.accrualType.${accrualType}`
  if (i18n.exists(key)) return i18n.t(key)
  return formatEnumLabel(accrualType)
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
    return i18n.t("peopleUi.leaveRequests.units.hour", { count: num, value: formatted })
  }
  return i18n.t("peopleUi.leaveRequests.units.day", { count: num, value: formatted })
}
