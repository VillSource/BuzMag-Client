import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { MailCheckIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react"
import type { UserRoleDto } from "@/api/generated/types/UserRoleDto"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { UserGroupsTab, UserRolesTab } from "@/components/admin-console/identity/user-detail-tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useIdentityUserDetailQueries } from "@/hooks/use-identity-users"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

export interface UserDetailPanelProps {
  user: IdentityUser | null
  isTogglingStatus: boolean
  isConfirmingEmail: boolean
  isAssigningRoles: boolean
  onOpenChange: (open: boolean) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onSaveRoles: (userId: string, roles: UserRoleDto[]) => Promise<unknown>
  onRequestDelete: (user: IdentityUser) => void
}

function UserStatusBadges({ user }: Readonly<{ user: IdentityUser }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={user.isActive ? "default" : "secondary"}>
        {user.isActive
          ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
          : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
      </Badge>
      <Badge variant={user.emailConfirmed ? "outline" : "secondary"}>
        {user.emailConfirmed
          ? _adminOrgT("adminUi.identity.users.status.verified")
          : _adminOrgT("adminUi.identity.users.status.unverified")}
      </Badge>
      {user.twoFactorEnabled && (
        <Badge variant="outline">
          <ShieldCheckIcon className="mr-1 size-3" />
          {_adminOrgT("adminUi.identity.users.status.twoFactor")}
        </Badge>
      )}
    </div>
  )
}

function UserSummaryHeader({
  user,
  isTogglingStatus,
  isConfirmingEmail,
  onToggleStatus,
  onConfirmEmail,
  onRequestDelete,
}: Readonly<{
  user: IdentityUser
  isTogglingStatus: boolean
  isConfirmingEmail: boolean
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const phoneSuffix = user.phoneNumber ? ` · ${user.phoneNumber}` : ""
  return (
    <div className="flex flex-col gap-3 border-b p-4">
      <div className="flex items-center gap-3">
        <Avatar size="lg">
          {user.imageUrl && <AvatarImage src={user.imageUrl} alt={user.fullName} />}
          <AvatarFallback>{user.initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <UserStatusBadges user={user} />
          <span className="truncate text-xs text-muted-foreground">
            @{user.userName}
            {phoneSuffix}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={isTogglingStatus}
          onClick={() => onToggleStatus(user)}
        >
          {isTogglingStatus && <Spinner className="size-3.5" />}
          {user.isActive
            ? _adminOrgT("adminConsole.text.kd65ded9428", { defaultValue: "Deactivate" })
            : _adminOrgT("adminConsole.text.k92ef08325a", { defaultValue: "Activate" })}
        </Button>
        {!user.emailConfirmed && (
          <Button
            variant="outline"
            size="sm"
            disabled={isConfirmingEmail}
            onClick={() => onConfirmEmail(user.id)}
          >
            {isConfirmingEmail ? <Spinner className="size-3.5" /> : <MailCheckIcon />}
            {_adminOrgT("adminConsole.text.kbfdda476b6", { defaultValue: "Confirm email" })}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto text-destructive hover:text-destructive"
          onClick={() => onRequestDelete(user)}
        >
          <Trash2Icon />
          {_adminOrgT("adminConsole.text.kf6fdbe48dc", { defaultValue: "Delete" })}
        </Button>
      </div>
    </div>
  )
}

export function UserDetailPanel({
  user,
  isTogglingStatus,
  isConfirmingEmail,
  isAssigningRoles,
  onOpenChange,
  onToggleStatus,
  onConfirmEmail,
  onSaveRoles,
  onRequestDelete,
}: Readonly<UserDetailPanelProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const details = useIdentityUserDetailQueries(user?.id ?? null)

  return (
    <AdminResponsivePanel
      open={Boolean(user)}
      onOpenChange={onOpenChange}
      title={user?.fullName ?? _adminOrgT("adminUi.identity.users.detail.fallbackTitle")}
      description={user?.email || user?.userName || undefined}
    >
      {user && (
        <div className="flex min-h-0 flex-1 flex-col">
          <UserSummaryHeader
            user={user}
            isTogglingStatus={isTogglingStatus}
            isConfirmingEmail={isConfirmingEmail}
            onToggleStatus={onToggleStatus}
            onConfirmEmail={onConfirmEmail}
            onRequestDelete={onRequestDelete}
          />
          <Tabs defaultValue="roles" className="flex min-h-0 flex-1 flex-col gap-0">
            <div className="border-b px-4 py-2">
              <TabsList>
                <TabsTrigger value="roles">
                  {_adminOrgT("adminConsole.text.k47dcc27d6e", { defaultValue: "Roles" })}
                </TabsTrigger>
                <TabsTrigger value="groups">
                  {_adminOrgT("adminUi.identity.users.detail.groupsTabCount", {
                    count: details.groups.length,
                  })}
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="roles" className="flex min-h-0 flex-1 flex-col">
              <UserRolesTab
                key={user.id}
                userId={user.id}
                roles={details.roles}
                isLoading={details.isLoadingRoles}
                isError={details.isRolesError}
                isSaving={isAssigningRoles}
                onRetry={details.refetchRoles}
                onSaveRoles={onSaveRoles}
              />
            </TabsContent>
            <TabsContent value="groups" className="flex min-h-0 flex-1 flex-col">
              <UserGroupsTab
                groups={details.groups}
                isLoading={details.isLoadingGroups}
                isError={details.isGroupsError}
                onRetry={details.refetchGroups}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </AdminResponsivePanel>
  )
}
