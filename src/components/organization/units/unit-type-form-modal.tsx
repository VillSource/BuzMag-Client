import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateOrganizationUnitTypeRequest } from "@/api/generated/types/CreateOrganizationUnitTypeRequest"
import type { OrganizationUnitTypeSummaryResponse } from "@/api/generated/types/OrganizationUnitTypeSummaryResponse"
import type { UpdateOrganizationUnitTypeRequest } from "@/api/generated/types/UpdateOrganizationUnitTypeRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

interface UnitTypeFormState {
  code: string
  name: string
  intlName: string
  level: string
  description: string
}

function buildInitialType(item: OrganizationUnitTypeSummaryResponse | null): UnitTypeFormState {
  if (!item) {
    return { code: "", name: "", intlName: "", level: "1", description: "" }
  }
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    level: String(item.level),
    description: safeStr(item.description),
  }
}

export interface UnitTypeFormModalProps {
  open: boolean
  item: OrganizationUnitTypeSummaryResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateOrganizationUnitTypeRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateOrganizationUnitTypeRequest) => Promise<unknown>
}

function UnitTypeFormFields({
  form,
  onFieldChange,
}: Readonly<{
  form: UnitTypeFormState
  onFieldChange: <K extends keyof UnitTypeFormState>(key: K, val: UnitTypeFormState[K]) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            placeholder={_adminOrgT("orgUi.unitTypes.form.codePlaceholder")}
            onChange={(e) => onFieldChange("code", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k3014b322a2", { defaultValue: "Hierarchy level *" })}
          </FieldLabel>
          <Input
            type="number"
            min={0}
            value={form.level}
            onChange={(e) => onFieldChange("level", e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          value={form.name}
          placeholder={_adminOrgT("organization.text.kdb40106a40", {
            defaultValue: "Department",
          })}
          onChange={(e) => onFieldChange("name", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kdf411eb729", { defaultValue: "International name *" })}
        </FieldLabel>
        <Input
          value={form.intlName}
          placeholder={_adminOrgT("organization.text.kdb40106a40", {
            defaultValue: "Department",
          })}
          onChange={(e) => onFieldChange("intlName", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          onChange={(e) => onFieldChange("description", e.target.value)}
        />
      </Field>
    </>
  )
}

function UnitTypeFormInner({
  item,
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<UnitTypeFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialType(item))
  const setField = <K extends keyof UnitTypeFormState>(key: K, val: UnitTypeFormState[K]) =>
    setForm((p) => ({ ...p, [key]: val }))

  const canSubmit = [form.code, form.name, form.intlName, form.level].every(
    (v) => v.trim().length > 0
  )

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      level: Number(form.level),
      description: normalizeNullableText(form.description),
    }
    try {
      if (item) {
        await onUpdate(item.refId, payload)
      } else {
        await onCreate({ ...payload, isActive: true })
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
          ? _adminOrgT("organization.text.k436e3f57fe", { defaultValue: "Edit unit type" })
          : _adminOrgT("organization.text.kf20c3fbd6a", { defaultValue: "Create unit type" })
      }
      description={_adminOrgT("organization.text.kd5bdc7b37f", {
        defaultValue: "Define structural hierarchy levels such as Division, Department, or Team.",
      })}
      desktopMaxWidthClass="sm:max-w-md"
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
          <Button type="submit" form="org-unit-type-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("organization.text.k907184485d", { defaultValue: "Create type" })}
          </Button>
        </>
      }
    >
      <form
        id="org-unit-type-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <UnitTypeFormFields form={form} onFieldChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function UnitTypeFormModal({ open, ...rest }: Readonly<UnitTypeFormModalProps>) {
  if (!open) {
    return null
  }
  return <UnitTypeFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
