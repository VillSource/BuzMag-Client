import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLegalEntityRequest } from "@/api/generated/types/CreateLegalEntityRequest"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { UpdateLegalEntityRequest } from "@/api/generated/types/UpdateLegalEntityRequest"
import {
  LegalEntityFormFields,
  type LegalEntityFormState,
} from "@/components/organization/legal-entities/legal-entity-form-fields"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

const EMPTY_ENTITY_FORM: LegalEntityFormState = {
  code: "",
  countryCode: "TH",
  legalName: "",
  intlName: "",
  taxId: "",
  baseCurrency: "THB",
  regNumber: "",
  fiscalYearStartMonth: "1",
  timeZoneId: "Asia/Bangkok",
  tradeName: "",
  hoBranchCode: "00000",
  hoName: "",
  hoIntlName: "",
  hoRawAddress: "",
}

function buildInitialState(entity: LegalEntityDetailResponse | null): LegalEntityFormState {
  if (!entity) {
    return EMPTY_ENTITY_FORM
  }
  const month = entity.fiscalYearStartMonth === null ? "1" : String(entity.fiscalYearStartMonth)
  return {
    ...EMPTY_ENTITY_FORM,
    code: entity.code,
    countryCode: entity.countryCode,
    legalName: entity.legalName,
    intlName: entity.intlName,
    taxId: entity.taxId,
    baseCurrency: entity.baseCurrency,
    regNumber: safeStr(entity.regNumber),
    fiscalYearStartMonth: month,
    timeZoneId: safeStr(entity.timeZoneId, "Asia/Bangkok"),
    tradeName: safeStr(entity.profile.tradeName),
  }
}

function buildCreateBody(form: LegalEntityFormState): CreateLegalEntityRequest {
  const fiscalMonth = form.fiscalYearStartMonth.trim() ? Number(form.fiscalYearStartMonth) : null
  return {
    code: form.code.trim(),
    countryCode: form.countryCode.trim().toUpperCase(),
    legalName: form.legalName.trim(),
    intlName: form.intlName.trim(),
    taxId: form.taxId.trim(),
    baseCurrency: form.baseCurrency.trim().toUpperCase(),
    regNumber: normalizeNullableText(form.regNumber),
    fiscalYearStartMonth: fiscalMonth,
    timeZoneId: normalizeNullableText(form.timeZoneId),
    profile: form.tradeName.trim() ? { tradeName: form.tradeName.trim() } : null,
    hoBranchCode: normalizeNullableText(form.hoBranchCode),
    hoName: normalizeNullableText(form.hoName),
    hoIntlName: normalizeNullableText(form.hoIntlName),
    hoAddress: form.hoRawAddress.trim() ? { rawAddress: form.hoRawAddress.trim() } : null,
  }
}

function buildUpdateBody(form: LegalEntityFormState): UpdateLegalEntityRequest {
  const fiscalMonth = form.fiscalYearStartMonth.trim() ? Number(form.fiscalYearStartMonth) : null
  return {
    code: form.code.trim(),
    legalName: form.legalName.trim(),
    intlName: form.intlName.trim(),
    taxId: form.taxId.trim(),
    baseCurrency: form.baseCurrency.trim().toUpperCase(),
    regNumber: normalizeNullableText(form.regNumber),
    fiscalYearStartMonth: fiscalMonth,
    timeZoneId: normalizeNullableText(form.timeZoneId),
  }
}

export interface LegalEntityFormModalProps {
  open: boolean
  entity: LegalEntityDetailResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateLegalEntityRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateLegalEntityRequest) => Promise<unknown>
}

function isFormValid(form: LegalEntityFormState, isEdit: boolean): boolean {
  const required = [form.code, form.legalName, form.intlName, form.taxId, form.baseCurrency]
  const hasBase = required.every((v) => v.trim().length > 0)
  return hasBase && (isEdit || form.countryCode.trim().length > 0)
}

function LegalEntityFormModalInner(props: Readonly<Omit<LegalEntityFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { entity, isPending, onOpenChange, onCreate, onUpdate } = props
  const isEdit = Boolean(entity)
  const [form, setForm] = React.useState<LegalEntityFormState>(() => buildInitialState(entity))

  const setField = <K extends keyof LegalEntityFormState>(key: K, value: LegalEntityFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const canSubmit = isFormValid(form, isEdit)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      if (entity) {
        await onUpdate(entity.refId, buildUpdateBody(form))
      } else {
        await onCreate(buildCreateBody(form))
      }
      onOpenChange(false)
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={
        isEdit
          ? _adminOrgT("organization.text.k57942dce35", { defaultValue: "Edit legal entity" })
          : _adminOrgT("organization.text.kf698553448", { defaultValue: "Create legal entity" })
      }
      description={
        entity
          ? _adminOrgT("orgUi.legalEntities.modal.editDescription", { code: entity.code })
          : _adminOrgT("orgUi.legalEntities.modal.createDescription")
      }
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
          <Button type="submit" form="org-legal-entity-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("organization.text.kc362917fb4", { defaultValue: "Create entity" })}
          </Button>
        </>
      }
    >
      <form
        id="org-legal-entity-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <LegalEntityFormFields form={form} isEdit={isEdit} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function LegalEntityFormModal({ open, ...rest }: Readonly<LegalEntityFormModalProps>) {
  if (!open) {
    return null
  }
  return <LegalEntityFormModalInner key={rest.entity?.refId ?? "new"} {...rest} />
}
