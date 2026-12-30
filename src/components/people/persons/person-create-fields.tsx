import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePeopleGenderOptions } from "@/hooks/use-people-lookups"

export interface CreatePersonFormState {
  title: string
  firstName: string
  middleName: string
  lastName: string
  internationalTitle: string
  internationalFirstName: string
  internationalMiddleName: string
  internationalLastName: string
  nickname: string
  primaryWorkEmail: string
  workPhone: string
  mobilePhone: string
  personalEmail: string
  dateOfBirth: string
  gender: string
  nationalityCode: string
  rawAddress: string
}

type FieldUpdater = <K extends keyof CreatePersonFormState>(
  key: K,
  val: CreatePersonFormState[K]
) => void

function PersonNameGroupFields({
  form,
  onChange,
}: Readonly<{
  form: CreatePersonFormState
  onChange: FieldUpdater
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-title">{tPeople("people.text_07452e2c45")}</Label>
          <Input
            id="p-title"
            placeholder={tPeople("peopleUi.persons.form.localTitlePlaceholder")}
            value={form.title}
            onChange={(e) => onChange("title", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-first">{tPeople("people.text_9c31ba5d0a")}</Label>
          <Input
            id="p-first"
            value={form.firstName}
            onChange={(e) => onChange("firstName", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-last">{tPeople("people.text_759afeec2b")}</Label>
          <Input
            id="p-last"
            value={form.lastName}
            onChange={(e) => onChange("lastName", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ititle">{tPeople("people.text_be9fa0a610")}</Label>
          <Input
            id="p-ititle"
            placeholder={tPeople("peopleUi.persons.form.intlTitlePlaceholder")}
            value={form.internationalTitle}
            onChange={(e) => onChange("internationalTitle", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ifirst">{tPeople("people.text_d899a57250")}</Label>
          <Input
            id="p-ifirst"
            value={form.internationalFirstName}
            onChange={(e) => onChange("internationalFirstName", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ilast">{tPeople("people.text_83728f84f6")}</Label>
          <Input
            id="p-ilast"
            value={form.internationalLastName}
            onChange={(e) => onChange("internationalLastName", e.target.value)}
          />
        </div>
      </div>
    </>
  )
}

function PersonContactAndBioFields({
  form,
  onChange,
}: Readonly<{
  form: CreatePersonFormState
  onChange: FieldUpdater
}>) {
  const { t: tPeople } = useTranslation()

  const genderQuery = usePeopleGenderOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-email">{tPeople("people.text_5132e3583c")}</Label>
          <Input
            id="p-email"
            type="email"
            placeholder={tPeople("peopleUi.persons.form.workEmailPlaceholder")}
            value={form.primaryWorkEmail}
            onChange={(e) => onChange("primaryWorkEmail", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-nick">{tPeople("people.text_ce2bd99c47")}</Label>
          <Input
            id="p-nick"
            value={form.nickname}
            onChange={(e) => onChange("nickname", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-wphone">{tPeople("people.text_16bc6c2ec5")}</Label>
          <Input
            id="p-wphone"
            value={form.workPhone}
            onChange={(e) => onChange("workPhone", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-mphone">{tPeople("people.text_e59c8a1b88")}</Label>
          <Input
            id="p-mphone"
            value={form.mobilePhone}
            onChange={(e) => onChange("mobilePhone", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-dob">{tPeople("people.text_9518425f41")}</Label>
          <PeopleDatePicker
            id="p-dob"
            value={form.dateOfBirth}
            onChange={(v) => onChange("dateOfBirth", v)}
            placeholder={tPeople("people.text_e4a5e43b61")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_8a754c61c2")}</Label>
          <OrgLookupSelect
            value={form.gender}
            onValueChange={(v) => onChange("gender", v)}
            options={genderQuery.options}
            placeholder={tPeople("people.text_589b2bca4f")}
            emptyOptionValue=""
            emptyOptionLabel={tPeople("people.text_a6e7eb706e")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-nat">{tPeople("people.text_4f57d8a029")}</Label>
          <Input
            id="p-nat"
            placeholder="TH"
            maxLength={3}
            className="uppercase"
            value={form.nationalityCode}
            onChange={(e) => onChange("nationalityCode", e.target.value)}
          />
        </div>
      </div>
    </>
  )
}

export function PersonCreateFields({
  form,
  onChange,
}: Readonly<{
  form: CreatePersonFormState
  onChange: FieldUpdater
}>) {
  return (
    <div className="flex flex-col gap-3.5">
      <PersonNameGroupFields form={form} onChange={onChange} />
      <PersonContactAndBioFields form={form} onChange={onChange} />
    </div>
  )
}
