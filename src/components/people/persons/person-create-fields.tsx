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
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-title">Local title *</Label>
          <Input
            id="p-title"
            placeholder="Mr. / Ms. / นาย"
            value={form.title}
            onChange={(e) => onChange("title", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-first">Local first name *</Label>
          <Input
            id="p-first"
            value={form.firstName}
            onChange={(e) => onChange("firstName", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-last">Local last name *</Label>
          <Input
            id="p-last"
            value={form.lastName}
            onChange={(e) => onChange("lastName", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ititle">Intl. title *</Label>
          <Input
            id="p-ititle"
            placeholder="Mr. / Ms."
            value={form.internationalTitle}
            onChange={(e) => onChange("internationalTitle", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ifirst">Intl. first name *</Label>
          <Input
            id="p-ifirst"
            value={form.internationalFirstName}
            onChange={(e) => onChange("internationalFirstName", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-ilast">Intl. last name *</Label>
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
  const genderQuery = usePeopleGenderOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-email">Primary work email *</Label>
          <Input
            id="p-email"
            type="email"
            placeholder="name@company.com"
            value={form.primaryWorkEmail}
            onChange={(e) => onChange("primaryWorkEmail", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-nick">Nickname</Label>
          <Input
            id="p-nick"
            value={form.nickname}
            onChange={(e) => onChange("nickname", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-wphone">Work phone</Label>
          <Input
            id="p-wphone"
            value={form.workPhone}
            onChange={(e) => onChange("workPhone", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-mphone">Mobile phone</Label>
          <Input
            id="p-mphone"
            value={form.mobilePhone}
            onChange={(e) => onChange("mobilePhone", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-dob">Date of birth</Label>
          <PeopleDatePicker
            id="p-dob"
            value={form.dateOfBirth}
            onChange={(v) => onChange("dateOfBirth", v)}
            placeholder="Select date of birth"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Gender</Label>
          <OrgLookupSelect
            value={form.gender}
            onValueChange={(v) => onChange("gender", v)}
            options={genderQuery.options}
            placeholder="Select gender"
            emptyOptionValue=""
            emptyOptionLabel="Unspecified"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-nat">Nationality (ISO)</Label>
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
