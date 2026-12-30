import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateJobGradeRequest } from "@/api/generated/types/CreateJobGradeRequest"
import type { JobGradeDetailResponse } from "@/api/generated/types/JobGradeDetailResponse"
import type { UpdateJobGradeRequest } from "@/api/generated/types/UpdateJobGradeRequest"
import {
  JobGradeFormFields,
  type GradeFormState,
} from "@/components/organization/jobs/job-grade-form-fields"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

function buildInitialGrade(item: JobGradeDetailResponse | null): GradeFormState {
  if (!item) {
    return {
      code: "",
      name: "",
      intlName: "",
      rankOrder: "10",
      category: "",
      description: "",
    }
  }
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    rankOrder: String(item.rankOrder),
    category: safeStr(item.category),
    description: safeStr(item.description),
  }
}

export interface JobGradeFormModalProps {
  open: boolean
  item: JobGradeDetailResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateJobGradeRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateJobGradeRequest) => Promise<unknown>
}

function GradeFormFooter({
  isPending,
  canSubmit,
  isEdit,
  onOpenChange,
}: Readonly<{
  isPending: boolean
  canSubmit: boolean
  isEdit: boolean
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => onOpenChange(false)}
      >
        {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
      </Button>
      <Button type="submit" form="org-job-grade-form" disabled={!canSubmit || isPending}>
        {isPending && <Spinner className="size-3.5" />}
        {isEdit
          ? _adminOrgT("organization.text.k179359b39e", { defaultValue: "Save changes" })
          : _adminOrgT("organization.text.k47f2d9a421", { defaultValue: "Create grade" })}
      </Button>
    </>
  )
}

function JobGradeFormInner({
  item,
  isPending,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<JobGradeFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialGrade(item))
  const setField = <K extends keyof GradeFormState>(key: K, val: GradeFormState[K]) =>
    setForm((p) => ({ ...p, [key]: val }))

  const rankOrder = Number(form.rankOrder)
  const isRankOrderValid =
    Boolean(form.rankOrder.trim()) && Number.isSafeInteger(rankOrder) && rankOrder >= 0
  const canSubmit =
    isRankOrderValid && [form.code, form.name, form.intlName].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      rankOrder,
      category: normalizeNullableText(form.category),
      description: normalizeNullableText(form.description),
    }
    try {
      await (item ? onUpdate(item.refId, payload) : onCreate({ ...payload, isActive: true }))
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title={
        isEdit
          ? _adminOrgT("organization.text.kbe34bc0efe", { defaultValue: "Edit job grade" })
          : _adminOrgT("organization.text.kc041a48529", { defaultValue: "Create job grade" })
      }
      description={_adminOrgT("organization.text.k5c494761ac", {
        defaultValue: "Define seniority grade and authority rank order.",
      })}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <GradeFormFooter
          isPending={isPending}
          canSubmit={canSubmit}
          isEdit={isEdit}
          onOpenChange={onOpenChange}
        />
      }
    >
      <form
        id="org-job-grade-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <JobGradeFormFields form={form} setField={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function JobGradeFormModal({ open, ...rest }: Readonly<JobGradeFormModalProps>) {
  if (!open) {
    return null
  }
  return <JobGradeFormInner key={rest.item?.refId ?? "new"} {...rest} />
}
