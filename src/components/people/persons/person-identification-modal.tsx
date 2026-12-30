import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import type { UpsertIdentificationRequest } from "@/api/generated/types/UpsertIdentificationRequest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { usePeopleIdentificationTypeOptions } from "@/hooks/use-people-lookups"
import { normalizeNullableText, safeStr, toDateInputValue } from "@/lib/people/people-api-parsers"

export function PersonIdentificationModal({
  open,
  item,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  item: PersonIdentificationDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpsertIdentificationRequest) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <IdentificationInner
      key={item?.referenceId ?? "new"}
      item={item}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

interface IdentificationFormValues {
  idType: string
  country: string
  docNo: string
  issuedDate: string
  expiryDate: string
  isPrimary: boolean
}

function IdentificationFields({
  values,
  onChange,
}: Readonly<{
  values: IdentificationFormValues
  onChange: <K extends keyof IdentificationFormValues>(
    key: K,
    value: IdentificationFormValues[K]
  ) => void
}>) {
  const { t: tPeople } = useTranslation()
  const idTypes = usePeopleIdentificationTypeOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_ddf2dc5966")}</Label>
          <OrgLookupSelect
            value={values.idType}
            onValueChange={(v) => onChange("idType", v)}
            options={idTypes.options}
            placeholder={tPeople("people.text_3deb745651")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_ff3533439d")}</Label>
          <Input
            maxLength={3}
            className="uppercase"
            value={values.country}
            onChange={(e) => onChange("country", e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{tPeople("people.text_05ddb3eedc")}</Label>
        <Input value={values.docNo} onChange={(e) => onChange("docNo", e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_0e49b07f73")}</Label>
          <PeopleDatePicker
            value={values.issuedDate}
            onChange={(v) => onChange("issuedDate", v)}
            placeholder={tPeople("people.text_0e49b07f73")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_6b440cd506")}</Label>
          <PeopleDatePicker
            value={values.expiryDate}
            onChange={(v) => onChange("expiryDate", v)}
            placeholder={tPeople("people.text_6b440cd506")}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={values.isPrimary}
          onCheckedChange={(c) => onChange("isPrimary", Boolean(c))}
        />
        {tPeople("people.text_02be665dd6")}
      </label>
    </>
  )
}

function IdentificationInner({
  item,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  item: PersonIdentificationDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpsertIdentificationRequest) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [values, setValues] = React.useState<IdentificationFormValues>(() => ({
    idType: item?.identificationType ?? "NationalId",
    country: item?.issuingCountryCode ?? "TH",
    docNo: safeStr(item?.documentNumber),
    issuedDate: toDateInputValue(item?.issuedDate),
    expiryDate: toDateInputValue(item?.expiryDate),
    isPrimary: item?.isPrimary ?? false,
  }))

  const setField = <K extends keyof IdentificationFormValues>(
    key: K,
    value: IdentificationFormValues[K]
  ) => setValues((prev) => ({ ...prev, [key]: value }))

  const canSubmit = [values.idType, values.country, values.docNo].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      await onSave({
        identificationRefId: item?.referenceId ?? null,
        identificationType: values.idType,
        issuingCountryCode: values.country.trim().toUpperCase(),
        documentNumber: values.docNo.trim(),
        issuedDate: normalizeNullableText(values.issuedDate),
        expiryDate: normalizeNullableText(values.expiryDate),
        isPrimary: values.isPrimary,
      })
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
        item ? tPeople("people.conditional.k0ec67eeea8") : tPeople("people.conditional.k8f232419f8")
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="person-id-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_e1d6afa60b")}
          </Button>
        </>
      }
    >
      <form
        id="person-id-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <IdentificationFields values={values} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}
