import {
  BellIcon,
  CheckIcon,
  ChevronDownIcon,
  MoonIcon,
  PanelLeftOpenIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react"
import type {
  ModuleConfig,
  ModuleMenuItem,
  ModuleSection,
  TenantInfo,
  UserProfile,
} from "@/adapters/types"
import type { ThemeMode } from "@/components/theme-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount } from "@/lib/shell-utils"

export interface TopActionBarProps {
  isMobile: boolean
  tenant: TenantInfo
  user: UserProfile
  activeModule?: ModuleConfig
  activeSection?: ModuleSection
  activeMenu?: ModuleMenuItem
  isNotificationsPage: boolean
  showExpandSecondaryNav: boolean
  unreadNotificationsCount: number
  isLoading?: boolean
  theme: ThemeMode
  onExpandSecondaryNav: () => void
  onSelectModuleRoot: () => void
  onSelectMenu: (menuId: string) => void
  onOpenSearch: () => void
  onToggleTheme: () => void
  onOpenNotifications: () => void
  onOpenProfile?: () => void
}

export function TopActionBar({
  isMobile,
  tenant,
  user,
  activeModule,
  activeSection,
  activeMenu,
  isNotificationsPage,
  showExpandSecondaryNav,
  unreadNotificationsCount,
  isLoading = false,
  theme,
  onExpandSecondaryNav,
  onSelectModuleRoot,
  onSelectMenu,
  onOpenSearch,
  onToggleTheme,
  onOpenNotifications,
  onOpenProfile,
}: TopActionBarProps) {
  const unreadBadge = formatBadgeCount(unreadNotificationsCount)

  if (isMobile) {
    const showSectionDropdown =
      !isNotificationsPage &&
      Boolean(activeModule) &&
      !activeModule?.fullWorkspace &&
      (activeModule?.sections.length ?? 0) > 0

    return (
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background px-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            variant="default"
            size="icon"
            className="rounded-full"
            onClick={onSelectModuleRoot}
            aria-label={tenant.name}
          >
            <span className="text-xs font-semibold">{tenant.brandInitial}</span>
          </Button>

          {showSectionDropdown && activeModule ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-auto min-w-0 px-2 py-1 text-left"
                  />
                }
              >
                <div className="flex min-w-0 flex-col items-start">
                  <span className="flex items-center gap-1 text-sm font-semibold leading-tight">
                    <span className="truncate">
                      {activeSection?.label ?? activeModule.name}
                    </span>
                    <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <AppIcon name={activeModule.icon} className="size-3" />
                    <span className="truncate">{activeModule.name}</span>
                  </span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60">
                {activeModule.sections.map((section, idx) => (
                  <DropdownMenuGroup key={section.id}>
                    {idx > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuLabel className="uppercase tracking-wider">
                      {section.label}
                    </DropdownMenuLabel>
                    {section.items.map((item) => {
                      const isSelected = item.id === activeMenu?.id
                      return (
                        <DropdownMenuItem
                          key={item.id}
                          onClick={() => onSelectMenu(item.id)}
                        >
                          <AppIcon name={item.icon} />
                          <span className="min-w-0 flex-1 truncate">
                            {item.label}
                          </span>
                          {isSelected && <CheckIcon className="ml-auto" />}
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuGroup>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold leading-tight">
                {isNotificationsPage
                  ? "Notifications"
                  : (activeModule?.name ?? tenant.name)}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {tenant.name}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isLoading && (
            <Spinner
              className="mr-0.5 size-3.5 text-muted-foreground"
              aria-label="Loading page"
            />
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSearch}
            aria-label="Search menus, actions, records"
          >
            <SearchIcon />
          </Button>

          <Button
            variant={isNotificationsPage ? "secondary" : "ghost"}
            size="icon"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative"
          >
            <BellIcon />
            {unreadBadge && (
              <Badge
                variant="destructive"
                className="pointer-events-none absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]"
              >
                {unreadBadge}
              </Badge>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={onOpenProfile}
            aria-label={`Account menu for ${user.name}`}
          >
            <Avatar size="default">
              {user.avatarUrl && (
                <AvatarImage src={user.avatarUrl} alt={user.name} />
              )}
              <AvatarFallback>{user.initials}</AvatarFallback>
            </Avatar>
          </Button>
        </div>
      </header>
    )
  }

  return (
    <header className="grid h-12 shrink-0 grid-cols-[1fr_minmax(18rem,26rem)_1fr] items-center gap-3 border-b bg-background px-4">
      <div className="flex min-w-0 items-center gap-2">
        {showExpandSecondaryNav && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onExpandSecondaryNav}
            aria-label="Expand menu"
          >
            <PanelLeftOpenIcon />
          </Button>
        )}

        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {activeModule && (
              <BreadcrumbItem className="min-w-0">
                {activeMenu && !activeModule.fullWorkspace ? (
                  <BreadcrumbLink
                    render={
                      <button
                        type="button"
                        onClick={onSelectModuleRoot}
                        className="inline-flex items-center gap-1.5"
                      />
                    }
                  >
                    <AppIcon name={activeModule.icon} className="size-4 shrink-0" />
                    <span className="truncate">{activeModule.name}</span>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="inline-flex items-center gap-1.5 font-medium">
                    <AppIcon name={activeModule.icon} className="size-4 shrink-0" />
                    <span className="truncate">{activeModule.name}</span>
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            )}

            {activeModule && activeMenu && !activeModule.fullWorkspace && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-medium">
                    {activeMenu.label}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        {isLoading && (
          <Spinner
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-label="Loading page"
          />
        )}
      </div>

      <Button
        variant="outline"
        size="default"
        onClick={onOpenSearch}
        className="w-full justify-between text-muted-foreground"
      >
        <span className="flex min-w-0 items-center gap-2">
          <SearchIcon />
          <span className="truncate">Search menus, actions, records...</span>
        </span>
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>

      <div className="flex items-center justify-end gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenNotifications}
          aria-label="Open notifications"
          className="relative"
        >
          <BellIcon />
          {unreadBadge && (
            <Badge
              variant="destructive"
              className="pointer-events-none absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]"
            >
              {unreadBadge}
            </Badge>
          )}
        </Button>
      </div>
    </header>
  )
}
