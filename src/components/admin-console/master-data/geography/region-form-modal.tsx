import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useRegionMutations } from "@/hooks/use-master-data-geography"

interface RegionFormState {
  countryCode: string | null
  code: string
  name: string
  internationalName: string
  regionType: string | null
  parentRegionCode: string | null
  postalCodePrefix: string
  sortOrder: string
}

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

function RegionFormFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RegionFormState
  isEditing: boolean
  patch: (next: Partial<RegionFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label>{_adminOrgT("adminConsole.text.k0f96626285", { defaultValue: "Country *" })}</Label>
        <MasterDataLookupSelect
          lookupKey="countries"
          value={form.countryCode}
          onChange={(val) => patch({ countryCode: val, parentRegionCode: null })}
          disabled={isEditing}
          placeholder={_adminOrgT("adminConsole.text.k3a45bb5c46", {
            defaultValue: "Select country…",
          })}
          title={_adminOrgT("adminConsole.text.k434b368d8f", { defaultValue: "Select Country" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="region-code">
          {_adminOrgT("adminConsole.text.k28f59afbb9", { defaultValue: "Region Code *" })}
        </Label>
        <Input
          id="region-code"
          value={form.code}
          onChange={(e) => patch({ code: e.target.value })}
          disabled={isEditing}
          placeholder="e.g. TH-10"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="region-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="region-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="region-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="region-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k69afea3420", { defaultValue: "Region Type" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="regionTypes"
          value={form.regionType}
          onChange={(val) => patch({ regionType: val })}
          placeholder={_adminOrgT("adminConsole.text.k5674f8bced", {
            defaultValue: "Select region type…",
          })}
          title={_adminOrgT("adminConsole.text.k61dea4f3fc", {
            defaultValue: "Select Region Type",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.kc8ec79da1e", { defaultValue: "Parent Region" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="regions"
          filters={form.countryCode ? { CountryCode: form.countryCode } : undefined}
          value={form.parentRegionCode}
          onChange={(val) => patch({ parentRegionCode: val })}
          disabled={!form.countryCode}
          placeholder={_adminOrgT("adminConsole.text.k5f75fca5a6", {
            defaultValue: "Optional parent region…",
          })}
          title={_adminOrgT("adminConsole.text.kb172a5803f", {
            defaultValue: "Select Parent Region",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="region-postal">
          {_adminOrgT("adminConsole.text.k4049953239", { defaultValue: "Postal Code Prefix" })}
        </Label>
        <Input
          id="region-postal"
          value={form.postalCodePrefix}
          onChange={(e) => patch({ postalCodePrefix: e.target.value })}
          placeholder="e.g. 10"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="region-sort">
          {_adminOrgT("adminConsole.text.k5b5417c8f8", { defaultValue: "Sort Order" })}
        </Label>
        <Input
          id="region-sort"
          type="number"
          value={form.sortOrder}
          onChange={(e) => patch({ sortOrder: e.target.value })}
        />
      </div>
    </>
  )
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
      title={editing ? `Edit Region ${editing.code}` : "Create Region"}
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
              : "Create Region"}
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
