import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLeaveRequestDraftCommand } from "@/api/generated/types/CreateLeaveRequestDraftCommand"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { PreviewLeaveRequestQuery } from "@/api/generated/types/PreviewLeaveRequestQuery"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import type { UpdateLeaveRequestDraftRequest } from "@/api/generated/types/UpdateLeaveRequestDraftRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  LeaveRequestComposerFields,
  type ComposerFormState,
} from "@/components/people/leave/requests/leave-request-composer-body"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { getAllowedLeavePortions } from "@/lib/people/leave-helpers"
import { toIsoDateString } from "@/lib/people/time-attendance-helpers"

export interface LeaveRequestComposerModalProps {
  open: boolean
  draft: LeaveRequestDto | null
  defaultEmployeeId?: string | null
  workerOptions: UnifiedOptionItemDto[]
  leaveTypes: LeaveTypeDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onPreview: (query: PreviewLeaveRequestQuery) => Promise<LeaveCalculationResultDto>
  onCreateDraft: (body: CreateLeaveRequestDraftCommand) => Promise<string>
  onUpdateDraft: (id: string, body: UpdateLeaveRequestDraftRequest) => Promise<unknown>
  onSubmitRequest: (id: string) => Promise<unknown>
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

function initialComposerState(props: LeaveRequestComposerModalProps): ComposerFormState {
  if (props.draft) {
    return initialDraftState(props.draft)
  }
  const today = toIsoDateString(new Date())
  const firstLt = props.leaveTypes[0] ?? null
  return {
    employeeId: props.defaultEmployeeId ?? props.workerOptions[0]?.value ?? null,
    leaveTypeId: firstLt?.refId ?? null,
    startDate: today,
    endDate: today,
    portion: getAllowedLeavePortions(firstLt)[0]?.value ?? "",
    hoursPerDay: "4",
    reason: "",
    attachmentRefs: [],
  }
}

function useLiveLeavePreview(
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

function buildDraftPayload(form: ComposerFormState): UpdateLeaveRequestDraftRequest {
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

function hasValidComposerInputs(form: ComposerFormState): boolean {
  if (!form.employeeId || !form.leaveTypeId || !form.portion) return false
  if (!form.startDate || !form.endDate) return false
  return form.startDate <= form.endDate
}

function isPreviewSubmittable(
  live: { preview: LeaveCalculationResultDto | null; loading: boolean; error: string | null },
  selectedLeaveType: LeaveTypeDto | null
): boolean {
  if (live.loading || live.error || !live.preview) return false
  if (live.preview.hasOverlap || live.preview.validationErrors.length > 0) return false
  return live.preview.hasSufficientBalance || Boolean(selectedLeaveType?.allowNegativeBalance)
}

function ComposerFooter({
  canSave,
  canSubmit,
  isPending,
  onClose,
  onPersist,
}: Readonly<{
  canSave: boolean
  canSubmit: boolean
  isPending: boolean
  onClose: () => void
  onPersist: (alsoSubmit: boolean) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <Button type="button" variant="outline" onClick={onClose}>
        {tPeople("people.text_77dfd2135f")}
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={!canSave || isPending}
        onClick={() => onPersist(false)}
      >
        {tPeople("people.text_cc1316dd19")}
      </Button>
      <Button type="button" disabled={!canSubmit || isPending} onClick={() => onPersist(true)}>
        {isPending && <Spinner className="size-3.5" />}
        {tPeople("peopleUi.leaveRequests.saveAndSubmit")}
      </Button>
    </>
  )
}

function ComposerInner(props: Readonly<LeaveRequestComposerModalProps>) {
  const { t: tPeople } = useTranslation()

  const [form, setForm] = React.useState(() => initialComposerState(props))
  const [savedDraftId, setSavedDraftId] = React.useState<string | null>(props.draft?.refId ?? null)
  const patch = (p: Partial<ComposerFormState>) => setForm((s) => ({ ...s, ...p }))
  const selectedLeaveType = props.leaveTypes.find((lt) => lt.refId === form.leaveTypeId) ?? null
  const canSave =
    getAllowedLeavePortions(selectedLeaveType).length > 0 && hasValidComposerInputs(form)
  const live = useLiveLeavePreview(form, savedDraftId, props.onPreview, canSave)
  const missingAttachment =
    Boolean(selectedLeaveType?.requiresAttachment) && form.attachmentRefs.length === 0
  const canSubmit = canSave && !missingAttachment && isPreviewSubmittable(live, selectedLeaveType)

  const persist = async (alsoSubmit: boolean) => {
    if (!canSave || !form.employeeId || props.isPending) return
    if (alsoSubmit && !canSubmit) return
    const base = buildDraftPayload(form)
    try {
      let id = savedDraftId
      if (id) {
        await props.onUpdateDraft(id, base)
      } else {
        id = await props.onCreateDraft({ employeeRefId: form.employeeId, ...base })
        setSavedDraftId(id)
      }
      if (alsoSubmit && id) {
        await props.onSubmitRequest(id)
      }
      props.onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        props.draft
          ? tPeople("people.conditional.editDraftRequest", { number: props.draft.requestNo })
          : tPeople("people.text_0f35f42bf1")
      }
      description={tPeople("people.text_069a45b691")}
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <ComposerFooter
          canSave={canSave}
          canSubmit={canSubmit}
          isPending={props.isPending}
          onClose={() => props.onOpenChange(false)}
          onPersist={(submit) => void persist(submit)}
        />
      }
    >
      <LeaveRequestComposerFields
        isEdit={Boolean(props.draft)}
        form={form}
        workerOptions={props.workerOptions}
        selectedLeaveType={selectedLeaveType}
        preview={live.preview}
        previewLoading={live.loading}
        previewError={live.error}
        onPatch={patch}
      />
    </OrgResponsiveModal>
  )
}

export function LeaveRequestComposerModal(props: Readonly<LeaveRequestComposerModalProps>) {
  if (!props.open) {
    return null
  }
  return <ComposerInner key={props.draft?.refId ?? "new"} {...props} />
}
