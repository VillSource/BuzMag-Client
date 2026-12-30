import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PersonSensitiveProfileDto } from "@/api/generated/types/PersonSensitiveProfileDto"
import type { UpdatePersonSensitiveRequest } from "@/api/generated/types/UpdatePersonSensitiveRequest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { usePeopleGenderOptions } from "@/hooks/use-people-lookups"
import {
  formatAddressSummary,
  normalizeNullableText,
  safeStr,
  toDateInputValue,
} from "@/lib/people/people-api-parsers"

export { PersonEmergencyContactModal } from "@/components/people/persons/person-emergency-contact-modal"
export { PersonIdentificationModal } from "@/components/people/persons/person-identification-modal"

export function PersonDemographicsModal({
  open,
  profile,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  profile: PersonSensitiveProfileDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpdatePersonSensitiveRequest) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <DemographicsInner
      profile={profile}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

interface DemographicsFormValues {
  dob: string
  gender: string
  nat: string
  personalEmail: string
  mobilePhone: string
  rawAddress: string
}

function DemographicsFields({
  values,
  onChange,
}: Readonly<{
  values: DemographicsFormValues
  onChange: <K extends keyof DemographicsFormValues>(
    key: K,
    value: DemographicsFormValues[K]
  ) => void
}>) {
  const { t: tPeople } = useTranslation()
  const genderQuery = usePeopleGenderOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_9518425f41")}</Label>
          <PeopleDatePicker
            value={values.dob}
            onChange={(v) => onChange("dob", v)}
            placeholder={tPeople("people.text_b64a36736c")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_8a754c61c2")}</Label>
          <OrgLookupSelect
            value={values.gender}
            onValueChange={(v) => onChange("gender", v)}
            options={genderQuery.options}
            placeholder={tPeople("people.text_8a754c61c2")}
            emptyOptionValue=""
            emptyOptionLabel={tPeople("people.text_a6e7eb706e")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_4f57d8a029")}</Label>
          <Input
            maxLength={3}
            className="uppercase"
            value={values.nat}
            onChange={(e) => onChange("nat", e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_09d8de9592")}</Label>
          <Input
            type="email"
            value={values.personalEmail}
            onChange={(e) => onChange("personalEmail", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_e59c8a1b88")}</Label>
          <Input
            value={values.mobilePhone}
            onChange={(e) => onChange("mobilePhone", e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{tPeople("people.text_40679b7602")}</Label>
        <Textarea
          rows={2}
          value={values.rawAddress}
          onChange={(e) => onChange("rawAddress", e.target.value)}
        />
      </div>
    </>
  )
}

function DemographicsInner({
  profile,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  profile: PersonSensitiveProfileDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpdatePersonSensitiveRequest) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [values, setValues] = React.useState<DemographicsFormValues>(() => {
    const summary = formatAddressSummary(profile?.currentAddress)
    return {
      dob: toDateInputValue(profile?.dateOfBirth),
      gender: safeStr(profile?.gender),
      nat: safeStr(profile?.nationalityCode),
      personalEmail: safeStr(profile?.personalEmail),
      mobilePhone: safeStr(profile?.mobilePhone),
      rawAddress: summary === "—" ? "" : summary,
    }
  })

  const setField = <K extends keyof DemographicsFormValues>(
    key: K,
    value: DemographicsFormValues[K]
  ) => setValues((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (isPending) {
      return
    }
    try {
      await onSave({
        dateOfBirth: normalizeNullableText(values.dob),
        gender: normalizeNullableText(values.gender),
        nationalityCode: normalizeNullableText(values.nat.toUpperCase()),
        personalEmail: normalizeNullableText(values.personalEmail),
        mobilePhone: normalizeNullableText(values.mobilePhone),
        currentAddress: values.rawAddress.trim() ? { rawAddress: values.rawAddress.trim() } : null,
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
      title={tPeople("people.text_0988972d51")}
      description={tPeople("people.text_61d9b119eb")}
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
          <Button type="submit" form="person-sensitive-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_75d4909173")}
          </Button>
        </>
      }
    >
      <form
        id="person-sensitive-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <DemographicsFields values={values} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}
