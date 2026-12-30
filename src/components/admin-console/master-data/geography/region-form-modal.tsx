import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import {
  RegionFormFields,
  type RegionFormState,
} from "@/components/admin-console/master-data/geography/region-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useRegionMutations } from "@/hooks/use-master-data-geography"

function getInitialRegionState(editing: RegionDto | null): RegionFormState {
  if (!editing) {
    return {
      countryCode: null,
      code: "",
      name: "",
      internationalName: "",
      regionType: "PROVINCE",
      parentRegionCode: null,
      postalCodePrefix: "",
      sortOrder: "0",
    }
  }
  return {
    countryCode: editing.countryAlpha2Code,
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    regionType: editing.regionType,
    parentRegionCode: editing.parentRegionCode,
    postalCodePrefix: editing.postalCodePrefix ?? "",
    sortOrder: String(editing.sortOrder),
  }
}

function isValidRegionForm(form: RegionFormState, isEditing: boolean): boolean {
  const hasCore = Boolean(form.name.trim()) && Boolean(form.internationalName.trim())
  const hasKey = isEditing || (Boolean(form.countryCode) && Boolean(form.code.trim()))
  return hasCore && hasKey
}

function buildRegionBody(form: RegionFormState) {
  return {
    name: form.name.trim(),
    internationalName: form.internationalName.trim(),
    regionType: form.regionType || "PROVINCE",
    parentRegionCode: form.parentRegionCode || null,
    postalCodePrefix: form.postalCodePrefix.trim() || null,
    sortOrder: Number(form.sortOrder) || 0,
  }
}

function RegionFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: RegionDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useRegionMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<RegionFormState>(() => getInitialRegionState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<RegionFormState>) => setForm((prev) => ({ ...prev, ...next }))

  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidRegionForm(form, isEditing) || isPending) {
      return
    }
    const common = buildRegionBody(form)
    if (editing) {
      update.mutate({ path: { code: editing.code }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate(
      {
        body: {
          countryCode: form.countryCode ?? "",
          code: form.code.trim(),
          ...common,
          isActive: true,
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form
      id="region-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <RegionFormFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function RegionFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: RegionDto | null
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
          ? _adminOrgT("adminUi.masterData.geography.regions.form.editTitle", {
              code: editing.code,
            })
          : _adminOrgT("adminUi.masterData.geography.regions.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.kc376929752", {
        defaultValue: "Manage country subdivisions, provinces, states, or districts.",
      })}
      desktopMaxWidthClass="sm:max-w-lg"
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
          <Button type="submit" form="region-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminUi.masterData.geography.regions.form.createTitle")}
          </Button>
        </>
      }
    >
      {open && (
        <RegionFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
