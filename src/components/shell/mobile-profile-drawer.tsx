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
  XIcon,
} from "lucide-react"
import type { TenantInfo, UserProfile } from "@/adapters/types"
import type { ThemeMode } from "@/components/theme-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { useMobileBackGesture } from "@/hooks/use-mobile-back-gesture"
import { formatBadgeCount } from "@/lib/shell-utils"

export interface MobileProfileDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: TenantInfo
  user: UserProfile
  theme: ThemeMode
  unreadNotificationsCount: number
  onToggleTheme: () => void
  onOpenNotifications: () => void
  onNavigateToPath: (path: string) => void
}

export function MobileProfileDrawer({
  open,
  onOpenChange,
  tenant,
  user,
  theme,
  unreadNotificationsCount,
  onToggleTheme,
  onOpenNotifications,
  onNavigateToPath,
}: MobileProfileDrawerProps) {
  const unreadBadge = formatBadgeCount(unreadNotificationsCount)
  const { markNavigatingAway } = useMobileBackGesture({
    open,
    enabled: true,
    onClose: () => onOpenChange(false),
  })

  const handleNavigate = (path: string) => {
    markNavigatingAway()
    onOpenChange(false)
    onNavigateToPath(path)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down">
      <DrawerContent className="h-dvh max-h-dvh bg-muted [--drawer-content-height:100dvh] data-[swipe-axis=y]:[--drawer-content-max-height:100dvh] data-[swipe-direction=down]:rounded-none data-[swipe-direction=down]:border-t-0 dark:bg-background">
        <DrawerHeader className="sr-only">
          <DrawerTitle>Account &amp; workspace</DrawerTitle>
          <DrawerDescription>
            Manage account details, theme preference, and workspace shortcuts
            for {user.name}.
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex h-14 shrink-0 items-center justify-between px-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            aria-label="Close account drawer"
          >
            <XIcon />
          </Button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {tenant.brandInitial}
            </span>
            <span className="truncate text-sm font-semibold">
              {tenant.name}
            </span>
          </div>

          <div className="size-9 shrink-0" aria-hidden="true" />
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pt-1 pb-8">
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
                  <p className="text-base font-semibold leading-tight">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <Badge variant="secondary" className="mt-1">
                    {user.role}
                  </Badge>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-1 rounded-full px-5"
                  onClick={() => handleNavigate("/settings/workspace")}
                >
                  Manage workspace profile
                </Button>
              </CardContent>
            </Card>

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
                  onClick={() => {
                    markNavigatingAway()
                    onOpenChange(false)
                    onOpenNotifications()
                  }}
                  className="h-auto justify-between rounded-lg px-3 py-2.5 font-normal"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <BellIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">
                      Notifications
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {unreadBadge && (
                      <Badge variant="destructive">{unreadBadge}</Badge>
                    )}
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

            <Card>
              <CardContent className="flex flex-col p-1.5">
                <Button
                  variant="ghost"
                  onClick={() => handleNavigate("/settings/workspace")}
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
                  onClick={() => handleNavigate("/admin-console/roles")}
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
                  onClick={() => handleNavigate("/support/queue")}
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
                  onClick={() => onOpenChange(false)}
                  className="h-auto justify-start gap-3 rounded-lg px-3 py-2.5 text-destructive hover:text-destructive"
                >
                  <LogOutIcon className="size-4 shrink-0" />
                  <span className="text-sm font-medium">Sign out</span>
                </Button>
              </CardContent>
            </Card>

            <p className="pt-1 text-center text-xs text-muted-foreground">
              {tenant.name} · Authorized Shell Access
            </p>
          </div>
        </ScrollArea>
      </DrawerContent>
    </Drawer>
  )
}
