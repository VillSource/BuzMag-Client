import {
  BellIcon,
  Building2Icon,
  ChevronRightIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SunIcon,
} from "lucide-react"
import type { TenantInfo, UserProfile } from "@/adapters/types"
import type { ThemeMode } from "@/components/theme-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"

export function ProfileSummaryCard({
  user,
  onManageWorkspace,
}: Readonly<{
  user: UserProfile
  onManageWorkspace: () => void
}>) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-5 text-center">
        <Avatar size="lg" className="size-16 text-lg">
          {user.avatarUrl && (
            <AvatarImage src={user.avatarUrl} alt={user.name} />
          )}
          <AvatarFallback className="text-base font-semibold">
            {user.initials}
          </AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-col items-center gap-1">
          <p className="text-base font-semibold leading-tight">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
          <Badge variant="secondary" className="mt-1">
            {user.role}
          </Badge>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="mt-1 rounded-full px-5"
          onClick={onManageWorkspace}
        >
          My Profile
        </Button>
      </CardContent>
    </Card>
  )
}

export interface ProfilePreferencesCardProps {
  tenant: TenantInfo
  theme: ThemeMode
  unreadBadge?: string | null
  onToggleTheme: () => void
  onOpenNotifications: () => void
}

export function ProfilePreferencesCard({
  tenant,
  theme,
  unreadBadge,
  onToggleTheme,
  onOpenNotifications,
}: Readonly<ProfilePreferencesCardProps>) {
  return (
    <Card>
      <CardContent className="flex flex-col p-1.5">
        <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {theme === "dark" ? (
              <SunIcon className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <MoonIcon className="size-4 shrink-0 text-muted-foreground" />
            )}
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">Dark Mode</span>
              <span className="text-xs text-muted-foreground">
                {theme === "dark"
                  ? "Dark appearance enabled"
                  : "Light appearance enabled"}
              </span>
            </div>
          </div>
          <Switch
            checked={theme === "dark"}
            onCheckedChange={onToggleTheme}
            aria-label="Toggle dark mode"
          />
        </div>

        <Separator className="my-1" />

        <Button
          variant="ghost"
          onClick={onOpenNotifications}
          className="h-auto justify-between rounded-lg px-3 py-2.5 font-normal"
        >
          <span className="flex min-w-0 items-center gap-3">
            <BellIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">Notifications</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {unreadBadge && <Badge variant="destructive">{unreadBadge}</Badge>}
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </span>
        </Button>

        <Separator className="my-1" />

        <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <Building2Icon className="size-4 shrink-0 text-muted-foreground" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">
                {tenant.name}
              </span>
              <span className="text-xs text-muted-foreground">
                Active workspace
              </span>
            </div>
          </div>
          <Badge variant="outline">
            {tenant.authorizedModulesCount} modules
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

export function ProfileShortcutsCard({
  onNavigate,
  onSignOut,
}: Readonly<{
  onNavigate: (path: string) => void
  onSignOut: () => void
}>) {
  return (
    <Card>
      <CardContent className="flex flex-col p-1.5">
        <Button
          variant="ghost"
          onClick={() => onNavigate("/settings/workspace")}
          className="h-auto justify-between rounded-lg px-3 py-2.5 font-normal"
        >
          <span className="flex min-w-0 items-center gap-3">
            <SettingsIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">
              Workspace Settings
            </span>
          </span>
          <ChevronRightIcon className="size-4 text-muted-foreground" />
        </Button>

        <Button
          variant="ghost"
          onClick={() => onNavigate("/admin-console/roles")}
          className="h-auto justify-between rounded-lg px-3 py-2.5 font-normal"
        >
          <span className="flex min-w-0 items-center gap-3">
            <ShieldCheckIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">
              Roles &amp; Security
            </span>
          </span>
          <ChevronRightIcon className="size-4 text-muted-foreground" />
        </Button>

        <Button
          variant="ghost"
          onClick={() => onNavigate("/support/queue")}
          className="h-auto justify-between rounded-lg px-3 py-2.5 font-normal"
        >
          <span className="flex min-w-0 items-center gap-3">
            <LifeBuoyIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">
              Help &amp; Support Desk
            </span>
          </span>
          <ChevronRightIcon className="size-4 text-muted-foreground" />
        </Button>

        <Separator className="my-1" />

        <Button
          variant="ghost"
          onClick={onSignOut}
          className="h-auto justify-start gap-3 rounded-lg px-3 py-2.5 text-destructive hover:text-destructive"
        >
          <LogOutIcon className="size-4 shrink-0" />
          <span className="text-sm font-medium">Sign out</span>
        </Button>
      </CardContent>
    </Card>
  )
}
