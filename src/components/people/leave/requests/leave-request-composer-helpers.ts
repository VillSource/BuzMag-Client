import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { PreviewLeaveRequestQuery } from "@/api/generated/types/PreviewLeaveRequestQuery"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import type { UpdateLeaveRequestDraftRequest } from "@/api/generated/types/UpdateLeaveRequestDraftRequest"
import type { ComposerFormState } from "@/components/people/leave/requests/leave-request-composer-body"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { getAllowedLeavePortions } from "@/lib/people/leave-helpers"
import { toIsoDateString } from "@/lib/people/time-attendance-helpers"

interface InitialComposerInput {
  draft: LeaveRequestDto | null
  defaultEmployeeId?: string | null
  workerOptions: UnifiedOptionItemDto[]
  leaveTypes: LeaveTypeDto[]
}

function initialDraftState(draft: LeaveRequestDto): ComposerFormState {
  const hrs = draft.requestedHoursPerDay
  return {
    employeeId: draft.employeeRefId,
    leaveTypeId: draft.leaveTypeRefId,
    startDate: draft.startDate.slice(0, 10),
    endDate: draft.endDate.slice(0, 10),
    portion: draft.portion,
    hoursPerDay: hrs !== null && hrs !== undefined ? String(hrs) : "4",
    reason: draft.reason ?? "",
    attachmentRefs: draft.attachmentRefs,
  }
}

export function initialComposerState(input: InitialComposerInput): ComposerFormState {
  if (input.draft) {
    return initialDraftState(input.draft)
  }
  const today = toIsoDateString(new Date())
  const firstLt = input.leaveTypes[0] ?? null
  return {
    employeeId: input.defaultEmployeeId ?? input.workerOptions[0]?.value ?? null,
    leaveTypeId: firstLt?.refId ?? null,
    startDate: today,
    endDate: today,
    portion: getAllowedLeavePortions(firstLt)[0]?.value ?? "",
    hoursPerDay: "4",
    reason: "",
    attachmentRefs: [],
  }
}

export function useLiveLeavePreview(
  form: ComposerFormState,
  excludeId: string | null,
  onPreview: (q: PreviewLeaveRequestQuery) => Promise<LeaveCalculationResultDto>,
  canPreview: boolean
) {
  const { t } = useTranslation()
  const [state, setState] = React.useState<{
    preview: LeaveCalculationResultDto | null
    loading: boolean
    error: string | null
  }>({ preview: null, loading: false, error: null })

  const previewRef = React.useRef(onPreview)
  React.useEffect(() => {
    previewRef.current = onPreview
  }, [onPreview])

  const datesInvalid = Boolean(form.startDate && form.endDate && form.startDate > form.endDate)

  React.useEffect(() => {
    if (!canPreview) {
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setState({ preview: null, loading: true, error: null })
      try {
        const res = await previewRef.current({
          employeeRefId: form.employeeId!,
          leaveTypeRefId: form.leaveTypeId!,
          startDate: form.startDate,
          endDate: form.endDate,
          portion: form.portion,
          requestedHoursPerDay: form.portion === "HOURS" ? Number(form.hoursPerDay) || 1 : null,
          excludeLeaveRequestRefId: excludeId,
        })
        if (!cancelled) setState({ preview: res, loading: false, error: null })
      } catch (err) {
        if (!cancelled) {
          setState({
            preview: null,
            loading: false,
            error: formatOrgError(err, t("peopleUi.leaveRequests.previewError")),
          })
        }
      }
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [
    form.employeeId,
    form.leaveTypeId,
    form.startDate,
    form.endDate,
    form.portion,
    form.hoursPerDay,
    canPreview,
    excludeId,
    t,
  ])

  if (datesInvalid)
    return {
      preview: null,
      loading: false,
      error: t("peopleUi.leaveRequests.validationEndDateBeforeStart"),
    }
  return canPreview ? state : { preview: null, loading: false, error: null }
}

export function buildDraftPayload(form: ComposerFormState): UpdateLeaveRequestDraftRequest {
  return {
    leaveTypeRefId: form.leaveTypeId!,
    startDate: form.startDate,
    endDate: form.endDate,
    portion: form.portion,
    requestedHoursPerDay: form.portion === "HOURS" ? Number(form.hoursPerDay) || 1 : null,
    reason: form.reason.trim() || null,
    attachmentRefs: form.attachmentRefs,
  }
}

export function hasValidComposerInputs(form: ComposerFormState): boolean {
  if (!form.employeeId || !form.leaveTypeId || !form.portion) return false
  if (!form.startDate || !form.endDate) return false
  return form.startDate <= form.endDate
}

export function isPreviewSubmittable(
  live: { preview: LeaveCalculationResultDto | null; loading: boolean; error: string | null },
  selectedLeaveType: LeaveTypeDto | null
): boolean {
  if (live.loading || live.error || !live.preview) return false
  if (live.preview.hasOverlap || live.preview.validationErrors.length > 0) return false
  return live.preview.hasSufficientBalance || Boolean(selectedLeaveType?.allowNegativeBalance)
}
