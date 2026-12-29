import * as React from "react"
import type { CreateJobGradeRequest } from "@/api/generated/types/CreateJobGradeRequest"
import type { JobGradeDetailResponse } from "@/api/generated/types/JobGradeDetailResponse"
import type { UpdateJobGradeRequest } from "@/api/generated/types/UpdateJobGradeRequest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useOrgJobLevelCategories } from "@/hooks/use-org-lookups"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

interface GradeFormState {
  code: string
  name: string
  intlName: string
  rankOrder: string
  category: string
  description: string
}

function GradeCodeAndRank({
  form,
  setField,
}: Readonly<{
  form: GradeFormState
  setField: <K extends keyof GradeFormState>(key: K, val: GradeFormState[K]) => void
}>) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field>
        <FieldLabel>Code *</FieldLabel>
        <Input
          value={form.code}
          placeholder="e.g. G5"
          onChange={(e) => setField("code", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>Rank order *</FieldLabel>
        <Input
          type="number"
          min={0}
          value={form.rankOrder}
          onChange={(e) => setField("rankOrder", e.target.value)}
        />
      </Field>
    </div>
  )
}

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

function toCategoryOptions(items: Array<{ key: string; displayName: string }>) {
  return items.map((c) => ({
    value: c.key,
    label: c.displayName,
    description: null,
    disable: false,
    metadata: {},
  }))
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
  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => onOpenChange(false)}
      >
        Cancel
      </Button>
      <Button type="submit" form="org-job-grade-form" disabled={!canSubmit || isPending}>
        {isPending && <Spinner className="size-3.5" />}
        {isEdit ? "Save changes" : "Create grade"}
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
  const isEdit = Boolean(item)
  const [form, setForm] = React.useState(() => buildInitialGrade(item))
  const setField = <K extends keyof GradeFormState>(key: K, val: GradeFormState[K]) =>
    setForm((p) => ({ ...p, [key]: val }))

  const categories = useOrgJobLevelCategories(true)
  const categoryOptions = React.useMemo(
    () => toCategoryOptions(categories.items),
    [categories.items]
  )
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
      title={isEdit ? "Edit job grade" : "Create job grade"}
      description="Define seniority grade and authority rank order."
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
        <GradeCodeAndRank form={form} setField={setField} />
        <Field>
          <FieldLabel>Name *</FieldLabel>
          <Input value={form.name} onChange={(e) => setField("name", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International name *</FieldLabel>
          <Input value={form.intlName} onChange={(e) => setField("intlName", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Level category</FieldLabel>
          <OrgLookupSelect
            value={form.category}
            options={categoryOptions}
            placeholder="None"
            emptyOptionValue=""
            emptyOptionLabel="None"
            onValueChange={(v) => setField("category", v)}
          />
        </Field>
        <Field>
          <FieldLabel>Description</FieldLabel>
          <Textarea
            rows={2}
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
          />
        </Field>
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
