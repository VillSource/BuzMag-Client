import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { ChangePersonLegalNameRequest } from "@/api/generated/types/ChangePersonLegalNameRequest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import type { UpdatePersonContactRequest } from "@/api/generated/types/UpdatePersonContactRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  safeStr,
  todayDateInputValue,
} from "@/lib/people/people-api-parsers"

export { PersonBindUserModal } from "@/components/people/persons/person-bind-user-modal"

export function PersonContactModal({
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
  onSave: (personRefId: string, body: UpdatePersonContactRequest) => Promise<unknown>
}>) {
  if (!open || !person) {
    return null
  }
  return (
    <PersonContactInner
      key={person.referenceId}
      person={person}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

function PersonContactInner({
  person,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  person: PersonDetailDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (personRefId: string, body: UpdatePersonContactRequest) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [email, setEmail] = React.useState(person.primaryWorkEmail)
  const [nickname, setNickname] = React.useState(safeStr(person.nickname))
  const [workPhone, setWorkPhone] = React.useState(safeStr(person.workPhone))
  const [reason, setReason] = React.useState("")
  const canSubmit = email.trim().length > 0

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      await onSave(person.referenceId, {
        primaryWorkEmail: email.trim(),
        nickname: normalizeNullableText(nickname),
        workPhone: normalizeNullableText(workPhone),
        avatarFileRefId: person.avatarFileRefId,
        reason: normalizeNullableText(reason),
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
      title={tPeople("people.text_be16368562")}
      description={person.fullName}
      footer={
        <>
          {" "}
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {" "}
            {tPeople("people.text_77dfd2135f")}{" "}
          </Button>{" "}
          <Button type="submit" form="person-contact-form" disabled={!canSubmit || isPending}>
            {" "}
            {isPending && <Spinner className="size-3.5" />} {tPeople("people.text_dbd673c6a7")}{" "}
          </Button>{" "}
        </>
      }
    >
      <form
        id="person-contact-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pc-email">{tPeople("people.text_5132e3583c")}</Label>
          <Input
            id="pc-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pc-nick">{tPeople("people.text_ce2bd99c47")}</Label>
            <Input id="pc-nick" value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pc-phone">{tPeople("people.text_16bc6c2ec5")}</Label>
            <Input id="pc-phone" value={workPhone} onChange={(e) => setWorkPhone(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pc-reason">{tPeople("people.text_62269d6285")}</Label>
          <Input
            id="pc-reason"
            placeholder={tPeople("people.text_33e3e56d91")}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}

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

  const [title, setTitle] = React.useState(person.title)
  const [firstName, setFirstName] = React.useState(person.firstName)
  const [lastName, setLastName] = React.useState(person.lastName)
  const [intlTitle, setIntlTitle] = React.useState(person.internationalTitle)
  const [intlFirst, setIntlFirst] = React.useState(person.internationalFirstName)
  const [intlLast, setIntlLast] = React.useState(person.internationalLastName)
  const [effectiveDate, setEffectiveDate] = React.useState(todayDateInputValue)
  const [reason, setReason] = React.useState("")

  const canSubmit = [
    title,
    firstName,
    lastName,
    intlTitle,
    intlFirst,
    intlLast,
    effectiveDate,
  ].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effUtc = fromDateInputValue(effectiveDate)
    if (!canSubmit || !effUtc || isPending) {
      return
    }
    try {
      await onSave(person.referenceId, {
        title: title.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        internationalTitle: intlTitle.trim(),
        internationalFirstName: intlFirst.trim(),
        internationalLastName: intlLast.trim(),
        effectiveFromUtc: effUtc,
        reason: normalizeNullableText(reason),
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_07452e2c45")}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_29bdeac5b3")}</Label>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_45a8fcc41c")}</Label>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_be9fa0a610")}</Label>
            <Input value={intlTitle} onChange={(e) => setIntlTitle(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_b1fd80ff8f")}</Label>
            <Input value={intlFirst} onChange={(e) => setIntlFirst(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_c39b1fce43")}</Label>
            <Input value={intlLast} onChange={(e) => setIntlLast(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_fef2dd9409")}</Label>
            <PeopleDatePicker value={effectiveDate} onChange={setEffectiveDate} clearable={false} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_f219cc0614")}</Label>
            <Input
              placeholder={tPeople("people.text_959a8d9376")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
