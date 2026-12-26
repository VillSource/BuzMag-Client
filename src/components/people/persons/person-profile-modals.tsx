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
      title="Edit contact profile"
      description={person.fullName}
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="person-contact-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Save contact
          </Button>
        </>
      }
    >
      <form id="person-contact-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pc-email">Primary work email *</Label>
          <Input id="pc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5"><Label htmlFor="pc-nick">Nickname</Label><Input id="pc-nick" value={nickname} onChange={(e) => setNickname(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="pc-phone">Work phone</Label><Input id="pc-phone" value={workPhone} onChange={(e) => setWorkPhone(e.target.value)} /></div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pc-reason">Change reason</Label>
          <Input id="pc-reason" placeholder="Optional audit note" value={reason} onChange={(e) => setReason(e.target.value)} />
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
  const [title, setTitle] = React.useState(person.title)
  const [firstName, setFirstName] = React.useState(person.firstName)
  const [lastName, setLastName] = React.useState(person.lastName)
  const [intlTitle, setIntlTitle] = React.useState(person.internationalTitle)
  const [intlFirst, setIntlFirst] = React.useState(person.internationalFirstName)
  const [intlLast, setIntlLast] = React.useState(person.internationalLastName)
  const [effectiveDate, setEffectiveDate] = React.useState(todayDateInputValue)
  const [reason, setReason] = React.useState("")

  const canSubmit = [title, firstName, lastName, intlTitle, intlFirst, intlLast, effectiveDate].every(
    (v) => v.trim().length > 0
  )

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
      title="Record legal name change"
      description="Appends an effective-dated legal name slice to bitemporal history."
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="person-name-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Record name change
          </Button>
        </>
      }
    >
      <form id="person-name-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5"><Label>Local title *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label>Local first *</Label><Input value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label>Local last *</Label><Input value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5"><Label>Intl. title *</Label><Input value={intlTitle} onChange={(e) => setIntlTitle(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label>Intl. first *</Label><Input value={intlFirst} onChange={(e) => setIntlFirst(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label>Intl. last *</Label><Input value={intlLast} onChange={(e) => setIntlLast(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5"><Label>Effective date *</Label><PeopleDatePicker value={effectiveDate} onChange={setEffectiveDate} clearable={false} /></div>
          <div className="flex flex-col gap-1.5"><Label>Reason</Label><Input placeholder="Marriage, deed poll, correction..." value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
