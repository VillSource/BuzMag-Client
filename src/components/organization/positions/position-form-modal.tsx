import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreatePositionRequest } from "@/api/generated/types/CreatePositionRequest"
import type { PositionDetailResponse } from "@/api/generated/types/PositionDetailResponse"
import type { UpdatePositionRequest } from "@/api/generated/types/UpdatePositionRequest"
import {
  PositionFormFields,
  type PositionFormState,
} from "@/components/organization/positions/position-form-fields"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  safeStr,
  toDateInputValue,
} from "@/lib/organization/org-api-parsers"

const EMPTY_POSITION_FORM: PositionFormState = {
  legalEntityRefId: "",
  orgUnitRefId: "",
  jobRefId: "",
  jobGradeRefId: "",
  code: "",
  title: "",
  intlTitle: "",
  costCenterRefId: "",
  reportsToRefId: "",
  dottedLineRefId: "",
  headcount: "1",
  approvalLimit: "",
  approvalCurrency: "",
  isLeadership: false,
  validFrom: "",
  validTo: "",
  description: "",
}

function buildInitialPosition(
  item: PositionDetailResponse | null,
  defaultLeRefId: string
): PositionFormState {
  if (!item) {
    return { ...EMPTY_POSITION_FORM, legalEntityRefId: defaultLeRefId }
  }
  const approval = item.approvalLimit === null ? "" : String(item.approvalLimit)
  return {
    legalEntityRefId: item.legalEntityRefId,
    orgUnitRefId: safeStr(item.orgUnitRefId),
    jobRefId: item.job.refId,
    jobGradeRefId: item.jobGrade.refId,
    code: item.code,
    title: item.title,
    intlTitle: item.intlTitle,
    costCenterRefId: safeStr(item.costCenter?.refId),
    reportsToRefId: safeStr(item.reportsTo?.refId),
    dottedLineRefId: safeStr(item.dottedLine?.refId),
    headcount: String(item.headcount),
    approvalLimit: approval,
    approvalCurrency: safeStr(item.approvalCurrency),
    isLeadership: item.isLeadership,
    validFrom: toDateInputValue(item.validFrom),
    validTo: toDateInputValue(item.validTo),
    description: safeStr(item.description),
  }
}

function isPositionValid(form: PositionFormState, isEdit: boolean): boolean {
  const base = [form.code, form.title, form.intlTitle, form.orgUnitRefId, form.jobRefId]
  const hasBase = base.every((v) => v.trim().length > 0)
  const extra = isEdit ? Boolean(form.jobGradeRefId) : Boolean(form.legalEntityRefId)
  return hasBase && extra
}

function buildPositionBase(form: PositionFormState) {
  return {
    orgUnitRefId: form.orgUnitRefId,
    jobRefId: form.jobRefId,
    code: form.code.trim(),
    title: form.title.trim(),
    intlTitle: form.intlTitle.trim(),
    description: normalizeNullableText(form.description),
    costCenterRefId: normalizeNullableText(form.costCenterRefId),
    reportsToRefId: normalizeNullableText(form.reportsToRefId),
    dottedLineRefId: normalizeNullableText(form.dottedLineRefId),
    headcount: Math.max(1, Number(form.headcount) || 1),
    approvalLimit: form.approvalLimit.trim() ? Number(form.approvalLimit) : null,
    approvalCurrency: normalizeNullableText(form.approvalCurrency),
    isLeadership: form.isLeadership,
    validFrom: fromDateInputValue(form.validFrom),
    validTo: fromDateInputValue(form.validTo),
  }
}

export interface PositionFormModalProps {
  open: boolean
  item: PositionDetailResponse | null
  defaultLegalEntityRefId?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreatePositionRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdatePositionRequest) => Promise<unknown>
}

function PositionFormInner({
  item,
  defaultLegalEntityRefId = "",
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<PositionFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialPosition(item, defaultLegalEntityRefId))
  const setField = <K extends keyof PositionFormState>(key: K, val: PositionFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const datesInvalid = Date.parse(form.validFrom) > Date.parse(form.validTo)
  const canSubmit = !datesInvalid && isPositionValid(form, isEdit)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const base = buildPositionBase(form)
    try {
      if (item) {
        await onUpdate(item.refId, { ...base, jobGradeRefId: form.jobGradeRefId })
      } else {
        await onCreate({
          ...base,
          legalEntityRefId: form.legalEntityRefId,
          jobGradeRefId: normalizeNullableText(form.jobGradeRefId),
          isActive: true,
        })
      }
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => {
        if (!isPending) {
          onOpenChange(n)
        }
      }}
      title={
        isEdit
          ? _adminOrgT("organization.text.kc989a5c372", { defaultValue: "Edit position" })
          : _adminOrgT("organization.text.k8b40310416", { defaultValue: "Create position" })
      }
      description={_adminOrgT("organization.text.k559d4e1cbd", {
        defaultValue:
          "Define a position seat, reporting hierarchy, headcount, and approval authority.",
      })}
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="org-position-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("organization.text.k8b40310416", { defaultValue: "Create position" })}
          </Button>
        </>
      }
    >
      <form
        id="org-position-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <PositionFormFields
          form={form}
          isEdit={isEdit}
          excludeSelfRefId={item?.refId}
          onChange={setField}
        />
        {datesInvalid && (
          <FieldError>
            {_adminOrgT("organization.text.kf591bb9082", {
              defaultValue: "Valid to must be on or after Valid from.",
            })}
          </FieldError>
        )}
      </form>
    </OrgResponsiveModal>
  )
}

export function PositionFormModal({ open, ...rest }: Readonly<PositionFormModalProps>) {
  if (!open) {
    return null
  }
  return <PositionFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
