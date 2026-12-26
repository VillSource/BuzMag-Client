import {
  BellIcon,
  CheckIcon,
  ChevronDownIcon,
  SearchIcon,
} from "lucide-react"
import type {
  ModuleConfig,
  ModuleMenuItem,
  ModuleSection,
  TenantInfo,
  UserProfile,
} from "@/adapters/types"
import { BrandLogo } from "@/components/brand/brand-logo"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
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
import { Spinner } from "@/components/ui/spinner"
import { AppIcon } from "@/lib/icon-registry"

interface MobileSectionDropdownProps {
  activeModule: ModuleConfig
  activeSection?: ModuleSection
  activeMenu?: ModuleMenuItem
  onSelectMenu: (menuId: string) => void
}

function MobileSectionDropdown({
  activeModule,
  activeSection,
  activeMenu,
  onSelectMenu,
}: Readonly<MobileSectionDropdownProps>) {
  return (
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
            <DropdownMenuLabel className="tracking-wider uppercase">
              {section.label}
            </DropdownMenuLabel>
            {section.items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onSelectMenu(item.id)}
              >
                <AppIcon name={item.icon} />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.id === activeMenu?.id && (
                  <CheckIcon className="ml-auto" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface MobileTopActionsProps {
  user: UserProfile
  isNotificationsPage: boolean
  unreadBadge?: string | null
  isLoading: boolean
  onOpenSearch: () => void
  onOpenNotifications: () => void
  onOpenProfile?: () => void
}

function MobileTopActions({
  user,
  isNotificationsPage,
  unreadBadge,
  isLoading,
  onOpenSearch,
  onOpenNotifications,
  onOpenProfile,
}: Readonly<MobileTopActionsProps>) {
  return (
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
  )
}

export interface MobileTopActionBarProps {
  tenant: TenantInfo
  user: UserProfile
  activeModule?: ModuleConfig
  activeSection?: ModuleSection
  activeMenu?: ModuleMenuItem
  isNotificationsPage: boolean
  unreadBadge?: string | null
  isLoading: boolean
  onSelectModuleRoot: () => void
  onSelectMenu: (menuId: string) => void
  onOpenSearch: () => void
  onOpenNotifications: () => void
  onOpenProfile?: () => void
}

export function MobileTopActionBar({
  tenant,
  user,
  activeModule,
  activeSection,
  activeMenu,
  isNotificationsPage,
  unreadBadge,
  isLoading,
  onSelectModuleRoot,
  onSelectMenu,
  onOpenSearch,
  onOpenNotifications,
  onOpenProfile,
}: Readonly<MobileTopActionBarProps>) {
  const canShowSectionMenu =
    !isNotificationsPage &&
    activeModule !== undefined &&
    !activeModule.fullWorkspace &&
    activeModule.sections.length > 0

  const fallbackTitle = isNotificationsPage
    ? "Notifications"
    : (activeModule?.name ?? tenant.name)

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background px-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full p-0 hover:bg-transparent hover:opacity-85"
          onClick={onSelectModuleRoot}
          aria-label={tenant.name}
        >
          <BrandLogo
            variant="icon"
            surface="filled"
            shape="circle"
            size="sm"
            tenantId={tenant.id}
            alt={tenant.name}
            className="size-full"
          />
        </Button>

        {canShowSectionMenu ? (
          <MobileSectionDropdown
            activeModule={activeModule}
            activeSection={activeSection}
            activeMenu={activeMenu}
            onSelectMenu={onSelectMenu}
          />
        ) : (
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold leading-tight">
              {fallbackTitle}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {tenant.name}
            </span>
          </div>
        )}
      </div>

      <MobileTopActions
        user={user}
        isNotificationsPage={isNotificationsPage}
        unreadBadge={unreadBadge}
        isLoading={isLoading}
        onOpenSearch={onOpenSearch}
        onOpenNotifications={onOpenNotifications}
        onOpenProfile={onOpenProfile}
      />
    </header>
  )
}
