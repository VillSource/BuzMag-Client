import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import {
  SequenceRuleFields,
  getInitialRuleState,
  isValidRuleForm,
  type SequenceRuleFormState,
} from "@/components/admin-console/master-data/sequences/sequence-rule-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useNumberSequenceMutations } from "@/hooks/use-master-data-sequences"

function buildRuleBody(form: SequenceRuleFormState) {
  return {
    name: form.name.trim(),
    internationalName: form.internationalName.trim(),
    formatTemplate: form.formatTemplate.trim(),
    resetPolicy: form.resetPolicy ?? "YEARLY",
    overflowPolicy: form.overflowPolicy ?? "EXPAND",
    prefix: form.prefix.trim() || null,
    suffix: form.suffix.trim() || null,
    scopeCode: form.scopeCode.trim() || null,
    startNumber: Number(form.startNumber) || 1,
    paddingLength: Number(form.paddingLength) || 4,
    timeZoneId: form.timeZoneId.trim() || "Asia/Bangkok",
    isDefaultForDocumentType: form.isDefault,
  }
}

function SequenceRuleFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: NumberSequenceRuleDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useNumberSequenceMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<SequenceRuleFormState>(() => getInitialRuleState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<SequenceRuleFormState>) => setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidRuleForm(form, isEditing) || isPending) {
      return
    }
    const common = buildRuleBody(form)
    if (editing) {
      update.mutate({ path: { code: editing.code }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate(
      {
        body: {
          code: form.code.trim(),
          documentTypeCode: form.documentTypeCode ?? "",
          ...common,
          isActive: true,
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form
      id="seq-rule-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <SequenceRuleFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function SequenceRuleFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: NumberSequenceRuleDto | null
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [isPending, setIsPending] = React.useState(false)

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={
        editing
          ? _adminOrgT("adminUi.masterData.sequences.form.editTitle", { code: editing.code })
          : _adminOrgT("adminUi.masterData.sequences.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.k8c6375fbb9", {
        defaultValue: "Configure document numbering templates and reset policies.",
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
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="seq-rule-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k90a7ac4854", { defaultValue: "Create Rule" })}
          </Button>
        </>
      }
    >
      {open && (
        <SequenceRuleFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
