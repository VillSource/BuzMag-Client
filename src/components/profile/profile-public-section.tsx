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
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor="gh-email">Email</Label>
        <Badge variant={isVerified ? "secondary" : "outline"} className="gap-1 text-[10px]">
          {isVerified && (
            <CheckCircle2Icon className="size-3 text-emerald-600 dark:text-emerald-400" />
          )}
          {isVerified ? "Verified" : "Unverified"}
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
          <Label htmlFor="gh-first-name">First name</Label>
          <Input
            id="gh-first-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gh-last-name">Last name</Label>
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
          Enter your first and last names.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-username">Username</Label>
        <Input id="gh-username" value={`@${identity.userName}`} disabled />
        <p className="text-xs text-muted-foreground">
          Your account handle is managed by your identity provider.
        </p>
      </div>

      <ProfilePublicEmail value={email} isVerified={identity.emailConfirmed} onChange={setEmail} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-phone">Phone number</Label>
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
          {isSaving ? "Updating..." : "Update profile"}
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
  const { identity, erpMock } = viewModel

  return (
    <div>
      <ProfileSettingsSectionHeader
        title="Public profile"
        description="Manage your personal identity and contact information."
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
