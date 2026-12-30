import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import type { UpdatePersonContactRequest } from "@/api/generated/types/UpdatePersonContactRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr } from "@/lib/people/people-api-parsers"

export { PersonBindUserModal } from "@/components/people/persons/person-bind-user-modal"
export { PersonLegalNameModal } from "@/components/people/persons/person-legal-name-modal"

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
