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
import {
  buildDraftPayload,
  hasValidComposerInputs,
  initialComposerState,
  isPreviewSubmittable,
  useLiveLeavePreview,
} from "@/components/people/leave/requests/leave-request-composer-helpers"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { getAllowedLeavePortions } from "@/lib/people/leave-helpers"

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
