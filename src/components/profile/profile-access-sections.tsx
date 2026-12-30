import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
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

function resolveTenantStatusKey(isActive?: boolean) {
  if (isActive === undefined) return "profile.dynamic.notAvailable"
  return isActive ? "profile.dynamic.active" : "profile.dynamic.inactive"
}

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
  const { t: _profileT } = useProfileTranslation()
  const [password, setPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("")
  const [validationError, setValidationError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if ([password, newPassword, confirmNewPassword].some((value) => !value.trim())) {
      setValidationError("profile.dynamic.passwordBlank")
      return
    }
    if (newPassword !== confirmNewPassword) {
      setValidationError("profile.dynamic.passwordMismatch")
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
        <Label htmlFor="gh-current-pw">
          {_profileT("profile.text.ke3053fbaa7", { defaultValue: "Old password" })}
        </Label>
        <Input
          id="gh-current-pw"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-new-pw">
          {_profileT("profile.text.kd850ee188c", { defaultValue: "New password" })}
        </Label>
        <Input
          id="gh-new-pw"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gh-confirm-pw">
          {_profileT("profile.text.kf85039fd8e", { defaultValue: "Confirm new password" })}
        </Label>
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
          {_profileT(validationError)}
        </p>
      )}
      <div className="pt-1">
        <Button type="submit" variant="outline" disabled={isSaving}>
          {_profileT(isSaving ? "profile.dynamic.updating" : "profile.dynamic.updatePassword")}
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
  const { t: _profileT } = useProfileTranslation()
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
          title={_profileT("profile.text.k8c684290ce", { defaultValue: "Change password" })}
          description={_profileT("profile.text.k88a014e966", {
            defaultValue: "Update your account password using the Identity API.",
          })}
          dataSource="live"
        />
        <ChangePasswordForm isSaving={isChangingPassword} onSubmit={onChangePassword} />
      </div>

      <div>
        <ProfileSettingsSectionHeader
          title={_profileT("profile.text.kcf4812f704", { defaultValue: "Authentication status" })}
          description={_profileT("profile.text.k7ce48b2917", {
            defaultValue: "Email verification and multi-factor authentication state.",
          })}
          dataSource="live"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label={_profileT("profile.text.kfa4351a21b", { defaultValue: "Email Verification" })}
              value={_profileT(
                identity.emailConfirmed ? "profile.dynamic.verified" : "profile.dynamic.pending"
              )}
              trailing={emailIcon}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.kba0bb494fa", {
                defaultValue: "Two-Factor Auth (2FA)",
              })}
              value={_profileT(
                identity.twoFactorEnabled ? "profile.dynamic.enabled" : "profile.dynamic.disabled"
              )}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.k47d555bbd1", { defaultValue: "Account State" })}
              value={_profileT(
                identity.isActive ? "profile.dynamic.active" : "profile.dynamic.suspended"
              )}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function PermissionsListCard({ permissions }: Readonly<{ permissions: string[] }>) {
  const { t: _profileT } = useProfileTranslation()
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
        title={_profileT("profile.dynamic.permissions", { count: permissions.length })}
        description={_profileT("profile.text.k78dcaafd9b", {
          defaultValue: "Effective permission claims assigned to your account.",
        })}
        dataSource="live"
        action={
          permissions.length > 0 ? (
            <div className="relative w-48 sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={permQuery}
                onChange={(e) => setPermQuery(e.target.value)}
                placeholder={_profileT("profile.text.k867953898c", {
                  defaultValue: "Filter permissions...",
                })}
                className="h-8 pl-8 text-xs"
              />
            </div>
          ) : null
        }
      />
      {filteredPermissions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {permissions.length === 0
            ? _profileT("profile.dynamic.noClaims")
            : _profileT("profile.dynamic.noMatches")}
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
  const { t: _profileT } = useProfileTranslation()
  const { tenantStatus, permissions } = viewModel

  return (
    <div className="flex flex-col gap-8">
      <div>
        <ProfileSettingsSectionHeader
          title={_profileT("profile.text.k603dd877e0", { defaultValue: "Workspace & tenant" })}
          description={_profileT("profile.text.k9db18054ac", {
            defaultValue: "Current tenant subscription and validity.",
          })}
          dataSource="live"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label={_profileT("profile.text.kbf1fdc30e6", { defaultValue: "Tenant Name" })}
              value={tenantStatus?.name ?? _profileT("profileUi.tenant.unavailable")}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.kae2f98a099", { defaultValue: "Plan" })}
              value={tenantStatus?.plan || _profileT("profileUi.tenant.defaultPlan")}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.k3956ee87a5", { defaultValue: "Tenant Status" })}
              value={_profileT(resolveTenantStatusKey(tenantStatus?.isActive))}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.ka51d3f5441", { defaultValue: "Valid Through" })}
              value={formatProfileDate(tenantStatus?.validUpto)}
            />
          </div>
        </div>
      </div>

      <PermissionsListCard permissions={permissions} />
    </div>
  )
}
