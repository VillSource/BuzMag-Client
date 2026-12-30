import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface RegionFormState {
  countryCode: string | null
  code: string
  name: string
  internationalName: string
  regionType: string | null
  parentRegionCode: string | null
  postalCodePrefix: string
  sortOrder: string
}

function RegionIdentityFields({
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
          placeholder={_adminOrgT("adminUi.masterData.geography.regions.form.codePlaceholder")}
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
    </>
  )
}

function RegionMetadataFields({
  form,
  patch,
}: Readonly<{
  form: RegionFormState
  patch: (next: Partial<RegionFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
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
          placeholder={_adminOrgT(
            "adminUi.masterData.geography.regions.form.postalPrefixPlaceholder"
          )}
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

export function RegionFormFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RegionFormState
  isEditing: boolean
  patch: (next: Partial<RegionFormState>) => void
}>) {
  return (
    <>
      <RegionIdentityFields form={form} isEditing={isEditing} patch={patch} />
      <RegionMetadataFields form={form} patch={patch} />
    </>
  )
}
