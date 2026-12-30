import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { UpdateLegalEntityProfileRequest } from "@/api/generated/types/UpdateLegalEntityProfileRequest"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr } from "@/lib/organization/org-api-parsers"

export function LegalEntityProfileTab({
  entity,
  isSaving,
  onSave,
}: Readonly<{
  entity: LegalEntityDetailResponse
  isSaving: boolean
  onSave: (refId: string, body: UpdateLegalEntityProfileRequest) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tradeName, setTradeName] = React.useState(safeStr(entity.profile.tradeName))
  const [logoUrl, setLogoUrl] = React.useState(safeStr(entity.profile.logoUrl))
  const [website, setWebsite] = React.useState(safeStr(entity.profile.website))
  const [email, setEmail] = React.useState(safeStr(entity.profile.email))
  const [phone, setPhone] = React.useState(safeStr(entity.profile.phone))

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    try {
      await onSave(entity.refId, {
        tradeName: normalizeNullableText(tradeName),
        logoUrl: normalizeNullableText(logoUrl),
        website: normalizeNullableText(website),
        email: normalizeNullableText(email),
        phone: normalizeNullableText(phone),
      })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5 p-4">
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k5d87cc7066", { defaultValue: "Trade name" })}
        </FieldLabel>
        <Input
          value={tradeName}
          placeholder={_adminOrgT("organization.text.k80c162e15b", {
            defaultValue: "Public brand or DBA name",
          })}
          onChange={(e) => setTradeName(e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k523eeafcdf", { defaultValue: "Logo URL" })}
        </FieldLabel>
        <Input
          value={logoUrl}
          placeholder={_adminOrgT("orgUi.legalEntities.profile.logoUrlPlaceholder")}
          onChange={(e) => setLogoUrl(e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k2e8a57cc5c", { defaultValue: "Website" })}
        </FieldLabel>
        <Input
          value={website}
          placeholder={_adminOrgT("orgUi.legalEntities.profile.websitePlaceholder")}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k726a1ceebd", { defaultValue: "Contact email" })}
          </FieldLabel>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k77064d5265", { defaultValue: "Phone" })}
          </FieldLabel>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end pt-2">
        <Button type="submit" size="sm" disabled={isSaving}>
          {isSaving && <Spinner className="size-3.5" />}
          {_adminOrgT("organization.text.kf597c0e820", { defaultValue: "Save profile" })}
        </Button>
      </div>
    </form>
  )
}
