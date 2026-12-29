import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import type { PersonSensitiveProfileDto } from "@/api/generated/types/PersonSensitiveProfileDto"
import type { UpdatePersonSensitiveRequest } from "@/api/generated/types/UpdatePersonSensitiveRequest"
import type { UpsertIdentificationRequest } from "@/api/generated/types/UpsertIdentificationRequest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  usePeopleGenderOptions,
  usePeopleIdentificationTypeOptions,
} from "@/hooks/use-people-lookups"
import {
  formatAddressSummary,
  normalizeNullableText,
  safeStr,
  toDateInputValue,
} from "@/lib/people/people-api-parsers"

export { PersonEmergencyContactModal } from "@/components/people/persons/person-emergency-contact-modal"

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

  const genderQuery = usePeopleGenderOptions()
  const [dob, setDob] = React.useState(() => toDateInputValue(profile?.dateOfBirth))
  const [gender, setGender] = React.useState(() => safeStr(profile?.gender))
  const [nat, setNat] = React.useState(() => safeStr(profile?.nationalityCode))
  const [personalEmail, setPersonalEmail] = React.useState(() => safeStr(profile?.personalEmail))
  const [mobilePhone, setMobilePhone] = React.useState(() => safeStr(profile?.mobilePhone))
  const [rawAddress, setRawAddress] = React.useState(() => {
    const summary = formatAddressSummary(profile?.currentAddress)
    return summary === "—" ? "" : summary
  })

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (isPending) {
      return
    }
    try {
      await onSave({
        dateOfBirth: normalizeNullableText(dob),
        gender: normalizeNullableText(gender),
        nationalityCode: normalizeNullableText(nat.toUpperCase()),
        personalEmail: normalizeNullableText(personalEmail),
        mobilePhone: normalizeNullableText(mobilePhone),
        currentAddress: rawAddress.trim() ? { rawAddress: rawAddress.trim() } : null,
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_9518425f41")}</Label>
            <PeopleDatePicker
              value={dob}
              onChange={setDob}
              placeholder={tPeople("people.text_b64a36736c")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_8a754c61c2")}</Label>
            <OrgLookupSelect
              value={gender}
              onValueChange={setGender}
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
              value={nat}
              onChange={(e) => setNat(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_09d8de9592")}</Label>
            <Input
              type="email"
              value={personalEmail}
              onChange={(e) => setPersonalEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_e59c8a1b88")}</Label>
            <Input value={mobilePhone} onChange={(e) => setMobilePhone(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_40679b7602")}</Label>
          <Textarea rows={2} value={rawAddress} onChange={(e) => setRawAddress(e.target.value)} />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}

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

  const idTypes = usePeopleIdentificationTypeOptions()
  const [idType, setIdType] = React.useState(() => item?.identificationType ?? "NationalId")
  const [country, setCountry] = React.useState(() => item?.issuingCountryCode ?? "TH")
  const [docNo, setDocNo] = React.useState(() => safeStr(item?.documentNumber))
  const [issuedDate, setIssuedDate] = React.useState(() => toDateInputValue(item?.issuedDate))
  const [expiryDate, setExpiryDate] = React.useState(() => toDateInputValue(item?.expiryDate))
  const [isPrimary, setIsPrimary] = React.useState(() => item?.isPrimary ?? false)

  const canSubmit = [idType, country, docNo].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      await onSave({
        identificationRefId: item?.referenceId ?? null,
        identificationType: idType,
        issuingCountryCode: country.trim().toUpperCase(),
        documentNumber: docNo.trim(),
        issuedDate: normalizeNullableText(issuedDate),
        expiryDate: normalizeNullableText(expiryDate),
        isPrimary,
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_ddf2dc5966")}</Label>
            <OrgLookupSelect
              value={idType}
              onValueChange={setIdType}
              options={idTypes.options}
              placeholder={tPeople("people.text_3deb745651")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_ff3533439d")}</Label>
            <Input
              maxLength={3}
              className="uppercase"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_05ddb3eedc")}</Label>
          <Input value={docNo} onChange={(e) => setDocNo(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_0e49b07f73")}</Label>
            <PeopleDatePicker
              value={issuedDate}
              onChange={setIssuedDate}
              placeholder={tPeople("people.text_0e49b07f73")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_6b440cd506")}</Label>
            <PeopleDatePicker
              value={expiryDate}
              onChange={setExpiryDate}
              placeholder={tPeople("people.text_6b440cd506")}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isPrimary} onCheckedChange={(c) => setIsPrimary(Boolean(c))} />
          {tPeople("people.text_02be665dd6")}
        </label>
      </form>
    </OrgResponsiveModal>
  )
}
