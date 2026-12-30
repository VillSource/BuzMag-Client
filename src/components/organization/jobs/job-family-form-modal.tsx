import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateJobFamilyRequest } from "@/api/generated/types/CreateJobFamilyRequest"
import type { JobFamilySummaryResponse } from "@/api/generated/types/JobFamilySummaryResponse"
import type { UpdateJobFamilyRequest } from "@/api/generated/types/UpdateJobFamilyRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

interface FamilyFormState {
  code: string
  name: string
  intlName: string
  description: string
}

function buildInitialFamily(item: JobFamilySummaryResponse | null): FamilyFormState {
  if (!item) {
    return { code: "", name: "", intlName: "", description: "" }
  }
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    description: safeStr(item.description),
  }
}

export interface JobFamilyFormModalProps {
  open: boolean
  item: JobFamilySummaryResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateJobFamilyRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateJobFamilyRequest) => Promise<unknown>
}

function JobFamilyFormFields({
  form,
  setField,
}: Readonly<{
  form: FamilyFormState
  setField: <K extends keyof FamilyFormState>(key: K, val: FamilyFormState[K]) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
        </FieldLabel>
        <Input
          value={form.code}
          placeholder={_adminOrgT("orgUi.jobFamilies.form.codePlaceholder")}
          onChange={(e) => setField("code", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          value={form.name}
          placeholder={_adminOrgT("orgUi.jobFamilies.form.namePlaceholder")}
          onChange={(e) => setField("name", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kdf411eb729", { defaultValue: "International name *" })}
        </FieldLabel>
        <Input
          value={form.intlName}
          placeholder={_adminOrgT("orgUi.jobFamilies.form.intlNamePlaceholder")}
          onChange={(e) => setField("intlName", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          onChange={(e) => setField("description", e.target.value)}
        />
      </Field>
    </>
  )
}

function JobFamilyFormInner({
  item,
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<JobFamilyFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialFamily(item))
  const setField = <K extends keyof FamilyFormState>(key: K, val: FamilyFormState[K]) =>
    setForm((p) => ({ ...p, [key]: val }))

  const canSubmit = [form.code, form.name, form.intlName].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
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
          ? _adminOrgT("orgUi.jobFamilies.modal.editTitle")
          : _adminOrgT("orgUi.jobFamilies.modal.createTitle")
      }
      description={_adminOrgT("organization.text.kf770d471fc", {
        defaultValue: "Group related job templates by professional discipline.",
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
          <Button type="submit" form="org-job-family-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("organization.text.kbfead69d4b", { defaultValue: "Create family" })}
          </Button>
        </>
      }
    >
      <form
        id="org-job-family-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <JobFamilyFormFields form={form} setField={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function JobFamilyFormModal({ open, ...rest }: Readonly<JobFamilyFormModalProps>) {
  if (!open) {
    return null
  }
  return <JobFamilyFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
