import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreatePersonCommand } from "@/api/generated/types/CreatePersonCommand"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  PersonCreateFields,
  type CreatePersonFormState,
} from "@/components/people/persons/person-create-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText } from "@/lib/people/people-api-parsers"

const INITIAL_FORM: CreatePersonFormState = {
  title: "Mr.",
  firstName: "",
  middleName: "",
  lastName: "",
  internationalTitle: "Mr.",
  internationalFirstName: "",
  internationalMiddleName: "",
  internationalLastName: "",
  nickname: "",
  primaryWorkEmail: "",
  workPhone: "",
  mobilePhone: "",
  personalEmail: "",
  dateOfBirth: "",
  gender: "",
  nationalityCode: "",
  rawAddress: "",
}

function isFormValid(f: CreatePersonFormState): boolean {
  return [
    f.title,
    f.firstName,
    f.lastName,
    f.internationalTitle,
    f.internationalFirstName,
    f.internationalLastName,
    f.primaryWorkEmail,
  ].every((val) => val.trim().length > 0)
}

export interface PersonCreateModalProps {
  open: boolean
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreatePersonCommand) => Promise<unknown>
}

function PersonCreateModalInner({
  isPending,
  onOpenChange,
  onCreate,
}: Readonly<Omit<PersonCreateModalProps, "open">>) {
  const { t: tPeople } = useTranslation()

  const [form, setForm] = React.useState<CreatePersonFormState>(INITIAL_FORM)
  const setField = <K extends keyof CreatePersonFormState>(key: K, val: CreatePersonFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const canSubmit = isFormValid(form)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      await onCreate({
        title: form.title.trim(),
        firstName: form.firstName.trim(),
        middleName: normalizeNullableText(form.middleName),
        lastName: form.lastName.trim(),
        internationalTitle: form.internationalTitle.trim(),
        internationalFirstName: form.internationalFirstName.trim(),
        internationalMiddleName: normalizeNullableText(form.internationalMiddleName),
        internationalLastName: form.internationalLastName.trim(),
        nickname: normalizeNullableText(form.nickname),
        primaryWorkEmail: form.primaryWorkEmail.trim(),
        workPhone: normalizeNullableText(form.workPhone),
        mobilePhone: normalizeNullableText(form.mobilePhone),
        personalEmail: normalizeNullableText(form.personalEmail),
        dateOfBirth: normalizeNullableText(form.dateOfBirth),
        gender: normalizeNullableText(form.gender),
        nationalityCode: normalizeNullableText(form.nationalityCode.toUpperCase()),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={tPeople("people.text_428b00ef7d")}
      description={tPeople("people.text_28610dffce")}
      desktopMaxWidthClass="sm:max-w-xl"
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
          <Button type="submit" form="people-create-person-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_34dcf38df0")}
          </Button>
        </>
      }
    >
      <form id="people-create-person-form" onSubmit={(e) => void handleSubmit(e)}>
        <PersonCreateFields form={form} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function PersonCreateModal({ open, ...rest }: Readonly<PersonCreateModalProps>) {
  if (!open) {
    return null
  }
  return <PersonCreateModalInner {...rest} />
}
