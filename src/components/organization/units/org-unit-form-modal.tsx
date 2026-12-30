import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateOrganizationUnitRequest } from "@/api/generated/types/CreateOrganizationUnitRequest"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import type { UpdateOrganizationUnitRequest } from "@/api/generated/types/UpdateOrganizationUnitRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  OrgUnitFormFields,
  type OrgUnitFormState,
} from "@/components/organization/units/org-unit-form-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

function buildInitialUnit(
  unit: OrganizationUnitDetailResponse | null,
  defaultLe: string,
  defaultParent: string
): OrgUnitFormState {
  if (!unit) {
    return {
      code: "",
      name: "",
      intlName: "",
      typeRefId: "",
      legalEntityRefId: defaultLe,
      parentRefId: defaultParent,
      costCenterRefId: "",
      managerRefId: "",
      allowExternalManager: false,
      description: "",
    }
  }
  return {
    code: unit.code,
    name: unit.name,
    intlName: unit.intlName,
    typeRefId: unit.type.refId,
    legalEntityRefId: safeStr(unit.legalEntityRefId, defaultLe),
    parentRefId: safeStr(unit.parentRefId, defaultParent),
    costCenterRefId: safeStr(unit.costCenterRefId),
    managerRefId: safeStr(unit.managerRefId),
    allowExternalManager: false,
    description: safeStr(unit.description),
  }
}

function isUnitFormValid(form: OrgUnitFormState): boolean {
  return [form.code, form.name, form.intlName, form.typeRefId].every((v) => v.trim().length > 0)
}

export interface OrgUnitFormModalProps {
  open: boolean
  unit: OrganizationUnitDetailResponse | null
  defaultLegalEntityRefId?: string
  defaultParentRefId?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateOrganizationUnitRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateOrganizationUnitRequest) => Promise<unknown>
}

function OrgUnitFormInner({
  unit,
  defaultLegalEntityRefId = "",
  defaultParentRefId = "",
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<OrgUnitFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(unit)
  const [form, setForm] = React.useState(() =>
    buildInitialUnit(unit, defaultLegalEntityRefId, defaultParentRefId)
  )
  const setField = <K extends keyof OrgUnitFormState>(key: K, val: OrgUnitFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const canSubmit = isUnitFormValid(form)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const base = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      typeRefId: form.typeRefId,
      description: normalizeNullableText(form.description),
      costCenterRefId: normalizeNullableText(form.costCenterRefId),
    }
    try {
      if (unit) {
        await onUpdate(unit.refId, base)
      } else {
        await onCreate({
          ...base,
          legalEntityRefId: normalizeNullableText(form.legalEntityRefId),
          parentRefId: normalizeNullableText(form.parentRefId),
          managerRefId: normalizeNullableText(form.managerRefId),
          allowExternalManager: form.allowExternalManager,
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
          ? _adminOrgT("organization.text.kbe814b1cc0", { defaultValue: "Edit organization unit" })
          : _adminOrgT("organization.text.k2d39aeb227", {
              defaultValue: "Create organization unit",
            })
      }
      description={
        unit
          ? _adminOrgT("orgUi.units.modal.editDescription", { code: unit.code })
          : _adminOrgT("orgUi.units.modal.createDescription")
      }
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
          <Button type="submit" form="org-unit-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("organization.text.k0e2460ab77", { defaultValue: "Create unit" })}
          </Button>
        </>
      }
    >
      <form
        id="org-unit-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <OrgUnitFormFields form={form} isEdit={isEdit} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function OrgUnitFormModal({ open, ...rest }: Readonly<OrgUnitFormModalProps>) {
  if (!open) {
    return null
  }
  const key = `${rest.unit?.refId ?? "new"}-${rest.defaultParentRefId ?? ""}`
  return <OrgUnitFormInner key={key} {...rest} />
}
