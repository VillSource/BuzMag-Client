import * as React from "react"
import type { CostCenterDetailResponse } from "@/api/generated/types/CostCenterDetailResponse"
import type { CreateCostCenterRequest } from "@/api/generated/types/CreateCostCenterRequest"
import type { UpdateCostCenterRequest } from "@/api/generated/types/UpdateCostCenterRequest"
import {
  CostCenterFormFields,
  type CostCenterFormState,
} from "@/components/organization/cost-centers/cost-center-form-fields"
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

function buildInitial(
  item: CostCenterDetailResponse | null,
  defaultLeRefId: string
): CostCenterFormState {
  if (!item) {
    return {
      legalEntityRefId: defaultLeRefId,
      code: "",
      name: "",
      intlName: "",
      functionType: "",
      parentRefId: "",
      orgUnitRefId: "",
      responsibleRefId: "",
      validFrom: "",
      validTo: "",
      description: "",
    }
  }
  return {
    legalEntityRefId: item.legalEntityRefId,
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    functionType: item.functionType.key,
    parentRefId: safeStr(item.parent?.refId),
    orgUnitRefId: safeStr(item.orgUnitRefId),
    responsibleRefId: safeStr(item.responsibleRefId),
    validFrom: toDateInputValue(item.validFrom),
    validTo: toDateInputValue(item.validTo),
    description: safeStr(item.description),
  }
}

function isCostCenterValid(form: CostCenterFormState, isEdit: boolean): boolean {
  const base = [form.code, form.name, form.intlName, form.functionType]
  return base.every((v) => v.trim().length > 0) && (isEdit || Boolean(form.legalEntityRefId))
}

export interface CostCenterFormModalProps {
  open: boolean
  item: CostCenterDetailResponse | null
  defaultLegalEntityRefId?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateCostCenterRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateCostCenterRequest) => Promise<unknown>
}

function CostCenterFormInner({
  item,
  defaultLegalEntityRefId = "",
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<CostCenterFormModalProps, "open">>) {
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitial(item, defaultLegalEntityRefId))
  const setField = <K extends keyof CostCenterFormState>(key: K, val: CostCenterFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const datesInvalid = Date.parse(form.validFrom) > Date.parse(form.validTo)
  const canSubmit = !datesInvalid && isCostCenterValid(form, isEdit)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const base = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      functionType: form.functionType,
      description: normalizeNullableText(form.description),
      parentRefId: normalizeNullableText(form.parentRefId),
      orgUnitRefId: normalizeNullableText(form.orgUnitRefId),
      responsibleRefId: normalizeNullableText(form.responsibleRefId),
      validFrom: fromDateInputValue(form.validFrom),
      validTo: fromDateInputValue(form.validTo),
    }
    try {
      if (item) {
        await onUpdate(item.refId, base)
      } else {
        await onCreate({
          ...base,
          legalEntityRefId: form.legalEntityRefId,
          isActive: true,
          isPostingBlocked: false,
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
      title={isEdit ? "Edit cost center" : "Create cost center"}
      description="Configure accounting cost center hierarchy and functional classification."
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="org-cost-center-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save changes" : "Create cost center"}
          </Button>
        </>
      }
    >
      <form
        id="org-cost-center-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <CostCenterFormFields
          form={form}
          isEdit={isEdit}
          excludeParentRefId={item?.refId}
          onChange={setField}
        />
        {datesInvalid && <FieldError>Valid to must be on or after Valid from.</FieldError>}
      </form>
    </OrgResponsiveModal>
  )
}

export function CostCenterFormModal({ open, ...rest }: Readonly<CostCenterFormModalProps>) {
  if (!open) {
    return null
  }
  return <CostCenterFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
