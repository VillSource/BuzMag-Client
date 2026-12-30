import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { ChangePersonLegalNameRequest } from "@/api/generated/types/ChangePersonLegalNameRequest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
} from "@/lib/people/people-api-parsers"

export function PersonLegalNameModal({
  open,
  person,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  person: PersonDetailDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (personRefId: string, body: ChangePersonLegalNameRequest) => Promise<unknown>
}>) {
  if (!open || !person) {
    return null
  }
  return (
    <PersonLegalNameInner
      key={person.referenceId}
      person={person}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

function PersonNameModalFooter({
  isPending,
  canSubmit,
  onClose,
}: Readonly<{ isPending: boolean; canSubmit: boolean; onClose: () => void }>) {
  const { t } = useTranslation()
  return (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
        {t("people.text_77dfd2135f")}
      </Button>
      <Button type="submit" form="person-name-form" disabled={!canSubmit || isPending}>
        {isPending && <Spinner className="size-3.5" />}
        {t("people.text_7c570f12c7")}
      </Button>
    </>
  )
}

interface PersonNameFormValues {
  title: string
  firstName: string
  lastName: string
  intlTitle: string
  intlFirst: string
  intlLast: string
  effectiveDate: string
  reason: string
}

function PersonLegalNameFields({
  values,
  onChange,
}: Readonly<{
  values: PersonNameFormValues
  onChange: <K extends keyof PersonNameFormValues>(key: K, value: PersonNameFormValues[K]) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_07452e2c45")}</Label>
          <Input value={values.title} onChange={(e) => onChange("title", e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_29bdeac5b3")}</Label>
          <Input value={values.firstName} onChange={(e) => onChange("firstName", e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_45a8fcc41c")}</Label>
          <Input value={values.lastName} onChange={(e) => onChange("lastName", e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_be9fa0a610")}</Label>
          <Input value={values.intlTitle} onChange={(e) => onChange("intlTitle", e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_b1fd80ff8f")}</Label>
          <Input value={values.intlFirst} onChange={(e) => onChange("intlFirst", e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_c39b1fce43")}</Label>
          <Input value={values.intlLast} onChange={(e) => onChange("intlLast", e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_fef2dd9409")}</Label>
          <PeopleDatePicker
            value={values.effectiveDate}
            onChange={(v) => onChange("effectiveDate", v)}
            clearable={false}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_f219cc0614")}</Label>
          <Input
            placeholder={tPeople("people.text_959a8d9376")}
            value={values.reason}
            onChange={(e) => onChange("reason", e.target.value)}
          />
        </div>
      </div>
    </>
  )
}

function PersonLegalNameInner({
  person,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  person: PersonDetailDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (personRefId: string, body: ChangePersonLegalNameRequest) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [values, setValues] = React.useState<PersonNameFormValues>(() => ({
    title: person.title,
    firstName: person.firstName,
    lastName: person.lastName,
    intlTitle: person.internationalTitle,
    intlFirst: person.internationalFirstName,
    intlLast: person.internationalLastName,
    effectiveDate: todayDateInputValue(),
    reason: "",
  }))

  const setField = <K extends keyof PersonNameFormValues>(key: K, value: PersonNameFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const canSubmit = [
    values.title,
    values.firstName,
    values.lastName,
    values.intlTitle,
    values.intlFirst,
    values.intlLast,
    values.effectiveDate,
  ].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effUtc = fromDateInputValue(values.effectiveDate)
    if (!canSubmit || !effUtc || isPending) {
      return
    }
    try {
      await onSave(person.referenceId, {
        title: values.title.trim(),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        internationalTitle: values.intlTitle.trim(),
        internationalFirstName: values.intlFirst.trim(),
        internationalLastName: values.intlLast.trim(),
        effectiveFromUtc: effUtc,
        reason: normalizeNullableText(values.reason),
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
      title={tPeople("people.text_e30310b92f")}
      description={tPeople("people.text_941c222cb7")}
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <PersonNameModalFooter
          isPending={isPending}
          canSubmit={canSubmit}
          onClose={() => onOpenChange(false)}
        />
      }
    >
      <form
        id="person-name-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <PersonLegalNameFields values={values} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}
