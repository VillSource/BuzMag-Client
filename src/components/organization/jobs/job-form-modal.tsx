import * as React from "react"
import type { CreateJobRequest } from "@/api/generated/types/CreateJobRequest"
import type { JobDetailResponse } from "@/api/generated/types/JobDetailResponse"
import type { UpdateJobRequest } from "@/api/generated/types/UpdateJobRequest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  useOrgJobFamilyOptions,
  useOrgJobGradeOptions,
} from "@/hooks/use-org-lookups"
import {
  normalizeNullableText,
  safeStr,
} from "@/lib/organization/org-api-parsers"

interface JobFormState {
  code: string
  name: string
  intlName: string
  jobGradeRefId: string
  familyRefId: string
  description: string
}

function buildInitialJob(item: JobDetailResponse | null): JobFormState {
  if (!item) {
    return {
      code: "",
      name: "",
      intlName: "",
      jobGradeRefId: "",
      familyRefId: "",
      description: "",
    }
  }
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    jobGradeRefId: item.jobGrade.refId,
    familyRefId: safeStr(item.family?.refId),
    description: safeStr(item.description),
  }
}

export interface JobFormModalProps {
  open: boolean
  item: JobDetailResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateJobRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateJobRequest) => Promise<unknown>
}

function JobFormInner({
  item,
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<JobFormModalProps, "open">>) {
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialJob(item))
  const setField = <K extends keyof JobFormState>(
    key: K,
    val: JobFormState[K]
  ) => setForm((p) => ({ ...p, [key]: val }))

  const families = useOrgJobFamilyOptions(true)
  const grades = useOrgJobGradeOptions(true)
  const canSubmit = [
    form.code,
    form.name,
    form.intlName,
    form.jobGradeRefId,
  ].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      jobGradeRefId: form.jobGradeRefId,
      familyRefId: normalizeNullableText(form.familyRefId),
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
      title={isEdit ? "Edit job" : "Create job"}
      description="Standardized job template mapped to a seniority grade and optional family."
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="org-job-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save changes" : "Create job"}
          </Button>
        </>
      }
    >
      <form id="org-job-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
        <Field>
          <FieldLabel>Code *</FieldLabel>
          <Input value={form.code} placeholder="e.g. SWE-SR" onChange={(e) => setField("code", e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel>Job name *</FieldLabel>
            <Input value={form.name} onChange={(e) => setField("name", e.target.value)} />
          </Field>
          <Field>
            <FieldLabel>International name *</FieldLabel>
            <Input value={form.intlName} onChange={(e) => setField("intlName", e.target.value)} />
          </Field>
        </div>
        <Field>
          <FieldLabel>Job grade *</FieldLabel>
          <OrgLookupSelect value={form.jobGradeRefId} options={grades.options} placeholder="Select job grade" onValueChange={(v) => setField("jobGradeRefId", v)} />
        </Field>
        <Field>
          <FieldLabel>Job family</FieldLabel>
          <OrgLookupSelect value={form.familyRefId} options={families.options} placeholder="None" emptyOptionValue="" emptyOptionLabel="None" onValueChange={(v) => setField("familyRefId", v)} />
        </Field>
        <Field>
          <FieldLabel>Description</FieldLabel>
          <Textarea rows={2} value={form.description} onChange={(e) => setField("description", e.target.value)} />
        </Field>
      </form>
    </OrgResponsiveModal>
  )
}

export function JobFormModal({ open, ...rest }: Readonly<JobFormModalProps>) {
  if (!open) {
    return null
  }
  return <JobFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
