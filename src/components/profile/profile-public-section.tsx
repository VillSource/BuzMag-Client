import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CheckCircle2Icon } from "lucide-react"
import { ProfileAvatarPreview } from "@/components/profile/profile-avatar-preview"
import { ProfileSettingsSectionHeader } from "@/components/profile/profile-section-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ProfileIdentityData, ProfileViewModel } from "@/lib/profile/profile-types"

function ProfilePublicEmail({
  value,
  isVerified,
  onChange,
}: Readonly<{
  value: string
  isVerified: boolean
  onChange: (value: string) => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor="gh-email">
          {_profileT("profile.text.k84add5b295", { defaultValue: "Email" })}
        </Label>
        <Badge variant={isVerified ? "secondary" : "outline"} className="gap-1 text-[10px]">
          {isVerified && (
            <CheckCircle2Icon className="size-3 text-emerald-600 dark:text-emerald-400" />
          )}
          {_profileT(isVerified ? "profile.dynamic.verified" : "profile.dynamic.unverified")}
        </Badge>
      </div>
      <Input
        id="gh-email"
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </div>
  )
}

function ProfileUsername({ userName }: Readonly<{ userName: string }>) {
  const { t } = useProfileTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="gh-username">
        {t("profile.text.k84c29015de", { defaultValue: "Username" })}
      </Label>
      <Input id="gh-username" value={`@${userName}`} disabled />
      <p className="text-xs text-muted-foreground">
        {t("profile.text.kd6cb956ecd", {
          defaultValue: "Your account handle is managed by your identity provider.",
        })}
      </p>
    </div>
  )
}

function ProfilePublicForm({
  identity,
  isSaving,
  onSave,
}: Readonly<{
  identity: ProfileIdentityData
  isSaving: boolean
  onSave: (values: {
    id?: string
    firstName: string
    lastName: string
    phoneNumber: string
    email: string
  }) => Promise<unknown>
}>) {
  const { t: _profileT } = useProfileTranslation()
  const [firstName, setFirstName] = React.useState(identity.firstName)
  const [lastName, setLastName] = React.useState(identity.lastName)
  const [email, setEmail] = React.useState(identity.email)
  const [phoneNumber, setPhoneNumber] = React.useState(identity.phoneNumber)
  const [showNameError, setShowNameError] = React.useState(false)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const trimmedFirstName = firstName.trim()
    const trimmedLastName = lastName.trim()
    if (!trimmedFirstName || !trimmedLastName) {
      setShowNameError(true)
      return
    }
    setShowNameError(false)
    await onSave({
      id: identity.id || undefined,
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      phoneNumber: phoneNumber.trim(),
      email: email.trim(),
    })
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex max-w-xl flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gh-first-name">
            {_profileT("profile.text.k7e568a9022", { defaultValue: "First name" })}
          </Label>
          <Input
            id="gh-first-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gh-last-name">
            {_profileT("profile.text.kadec36a821", { defaultValue: "Last name" })}
          </Label>
          <Input
            id="gh-last-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
      </div>

      {showNameError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {_profileT("profile.text.k8039fc73eb", {
            defaultValue: "Enter your first and last names.",
          })}
        </p>
      )}

      <ProfileUsername userName={identity.userName} />

      <ProfilePublicEmail value={email} isVerified={identity.emailConfirmed} onChange={setEmail} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-phone">
          {_profileT("profile.text.k8961d3bf56", { defaultValue: "Phone number" })}
        </Label>
        <Input
          id="gh-phone"
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="+1 (555) 000-0000"
        />
      </div>

      <div className="pt-2">
        <Button type="submit" disabled={isSaving}>
          {_profileT(isSaving ? "profile.dynamic.updating" : "profile.dynamic.updateProfile")}
        </Button>
      </div>
    </form>
  )
}

export function ProfilePublicSection({
  viewModel,
  isSaving,
  isUpdatingImage,
  onSave,
  onUploadImage,
  onRemoveImage,
}: Readonly<{
  viewModel: ProfileViewModel
  isSaving: boolean
  isUpdatingImage: boolean
  onSave: (values: {
    id?: string
    firstName: string
    lastName: string
    phoneNumber: string
    email: string
  }) => Promise<unknown>
  onUploadImage: (file: File) => Promise<unknown>
  onRemoveImage: () => Promise<unknown>
}>) {
  const { t: _profileT } = useProfileTranslation()
  const { identity, erpMock } = viewModel

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={_profileT("profile.text.k219f3b54df", { defaultValue: "Public profile" })}
        description={_profileT("profile.text.k07a94b1434", {
          defaultValue: "Manage your personal identity and contact information.",
        })}
        dataSource="live"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_220px]">
        <ProfilePublicForm identity={identity} isSaving={isSaving} onSave={onSave} />

        <ProfileAvatarPreview
          identity={identity}
          employeeCode={erpMock.employment.employeeCode}
          jobTitle={erpMock.employment.jobTitle}
          isUpdatingImage={isUpdatingImage}
          onUploadImage={onUploadImage}
          onRemoveImage={onRemoveImage}
        />
      </div>
    </div>
  )
}
