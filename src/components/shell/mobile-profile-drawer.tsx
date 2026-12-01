import { XIcon } from "lucide-react"
import type { TenantInfo, UserProfile } from "@/adapters/types"
import { BrandLogo } from "@/components/brand/brand-logo"
import {
  ProfilePreferencesCard,
  ProfileShortcutsCard,
  ProfileSummaryCard,
} from "@/components/shell/mobile-profile-sections"
import type { ThemeMode } from "@/components/theme-context"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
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
  onSignOut: () => void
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
  onSignOut,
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

  const handleOpenNotifications = () => {
    markNavigatingAway()
    onOpenChange(false)
    onOpenNotifications()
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
            <BrandLogo
              variant="icon"
              surface="filled"
              shape="circle"
              size="xs"
              tenantId={tenant.id}
              alt={tenant.name}
            />
            <span className="truncate text-sm font-semibold">
              {tenant.name}
            </span>
          </div>

          <div className="size-9 shrink-0" aria-hidden="true" />
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pt-1 pb-8">
            <ProfileSummaryCard
              user={user}
              onManageWorkspace={() => handleNavigate("/settings/workspace")}
            />

            <ProfilePreferencesCard
              tenant={tenant}
              theme={theme}
              unreadBadge={unreadBadge}
              onToggleTheme={onToggleTheme}
              onOpenNotifications={handleOpenNotifications}
            />

            <ProfileShortcutsCard
              onNavigate={handleNavigate}
              onSignOut={() => {
                markNavigatingAway()
                onOpenChange(false)
                onSignOut()
              }}
            />

            <p className="pt-1 text-center text-xs text-muted-foreground">
              {tenant.name} · Authorized Shell Access
            </p>
          </div>
        </ScrollArea>
      </DrawerContent>
    </Drawer>
  )
}
