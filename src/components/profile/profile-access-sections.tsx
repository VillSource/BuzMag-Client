import * as React from "react"
import { SearchIcon, ShieldAlertIcon, ShieldCheckIcon } from "lucide-react"
import {
  ProfileSettingsRow,
  ProfileSettingsSectionHeader,
} from "@/components/profile/profile-section-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatProfileDate } from "@/lib/profile/profile-parsers"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function ChangePasswordForm({
  isSaving,
  onSubmit,
}: Readonly<{
  isSaving: boolean
  onSubmit: (values: {
    password: string
    newPassword: string
    confirmNewPassword: string
  }) => Promise<unknown>
}>) {
  const [password, setPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("")
  const [validationError, setValidationError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if ([password, newPassword, confirmNewPassword].some((value) => !value.trim())) {
      setValidationError("Enter a non-blank password in each field.")
      return
    }
    if (newPassword !== confirmNewPassword) {
      setValidationError("New password and confirmation do not match.")
      return
    }
    setValidationError(null)
    try {
      await onSubmit({ password, newPassword, confirmNewPassword })
      setPassword("")
      setNewPassword("")
      setConfirmNewPassword("")
    } catch {
      // Error toast handled by useProfileMutations
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex max-w-md flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-current-pw">Old password</Label>
        <Input
          id="gh-current-pw"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-new-pw">New password</Label>
        <Input
          id="gh-new-pw"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-confirm-pw">Confirm new password</Label>
        <Input
          id="gh-confirm-pw"
          type="password"
          value={confirmNewPassword}
          onChange={(e) => setConfirmNewPassword(e.target.value)}
          required
        />
      </div>
      {validationError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {validationError}
        </p>
      )}
      <div className="pt-1">
        <Button type="submit" variant="outline" disabled={isSaving}>
          {isSaving ? "Updating..." : "Update password"}
        </Button>
      </div>
    </form>
  )
}

export function ProfilePasswordSecuritySection({
  viewModel,
  isChangingPassword,
  onChangePassword,
}: Readonly<{
  viewModel: ProfileViewModel
  isChangingPassword: boolean
  onChangePassword: (values: {
    password: string
    newPassword: string
    confirmNewPassword: string
  }) => Promise<unknown>
}>) {
  const { identity } = viewModel
  const emailIcon = identity.emailConfirmed ? (
    <ShieldCheckIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
  ) : (
    <ShieldAlertIcon className="size-3.5 text-amber-500" />
  )

  return (
    <div className="flex flex-col gap-8">
      <div>
        <ProfileSettingsSectionHeader
          title="Change password"
          description="Update your account password using the Identity API."
          dataSource="live"
        />
        <ChangePasswordForm isSaving={isChangingPassword} onSubmit={onChangePassword} />
      </div>

      <div>
        <ProfileSettingsSectionHeader
          title="Authentication status"
          description="Email verification and multi-factor authentication state."
          dataSource="live"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label="Email Verification"
              value={identity.emailConfirmed ? "Verified" : "Pending"}
              trailing={emailIcon}
            />
            <ProfileSettingsRow
              label="Two-Factor Auth (2FA)"
              value={identity.twoFactorEnabled ? "Enabled" : "Disabled"}
            />
            <ProfileSettingsRow
              label="Account State"
              value={identity.isActive ? "Active" : "Suspended"}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function PermissionsListCard({ permissions }: Readonly<{ permissions: string[] }>) {
  const [permQuery, setPermQuery] = React.useState("")

  const filteredPermissions = React.useMemo(() => {
    const q = permQuery.trim().toLowerCase()
    if (!q) {
      return permissions
    }
    return permissions.filter((perm) => perm.toLowerCase().includes(q))
  }, [permQuery, permissions])

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={`Granted permissions (${permissions.length})`}
        description="Effective permission claims assigned to your account."
        dataSource="live"
        action={
          permissions.length > 0 ? (
            <div className="relative w-48 sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={permQuery}
                onChange={(e) => setPermQuery(e.target.value)}
                placeholder="Filter permissions..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          ) : null
        }
      />
      {filteredPermissions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {permissions.length === 0
            ? "No permission claims returned."
            : "No permissions match your filter."}
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 rounded-lg border p-4">
          {filteredPermissions.map((perm) => (
            <Badge key={perm} variant="outline" className="font-mono text-[11px]">
              {perm}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

export function ProfileWorkspaceAccessSection({
  viewModel,
}: Readonly<{
  viewModel: ProfileViewModel
}>) {
  const { tenantStatus, permissions } = viewModel

  return (
    <div className="flex flex-col gap-8">
      <div>
        <ProfileSettingsSectionHeader
          title="Workspace & tenant"
          description="Current tenant subscription and validity."
          dataSource="live"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label="Tenant Name"
              value={tenantStatus?.name ?? "Northwind Retail"}
            />
            <ProfileSettingsRow label="Plan" value={tenantStatus?.plan || "Enterprise"} />
            <ProfileSettingsRow
              label="Tenant Status"
              value={tenantStatus?.isActive === false ? "Inactive" : "Active"}
            />
            <ProfileSettingsRow
              label="Valid Through"
              value={formatProfileDate(tenantStatus?.validUpto)}
            />
          </div>
        </div>
      </div>

      <PermissionsListCard permissions={permissions} />
    </div>
  )
}
