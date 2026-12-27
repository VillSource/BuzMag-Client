import * as React from "react"
import { LogOutIcon, MoreHorizontalIcon, UserIcon } from "lucide-react"
import type { ModuleConfig, TenantInfo, UserProfile } from "@/adapters/types"
import { BrandLogo } from "@/components/brand/brand-logo"
import { AllModulesView } from "@/components/shell/all-modules-view"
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount } from "@/lib/shell-utils"

export interface DesktopMiniRailProps {
  tenant: TenantInfo
  user: UserProfile
  railModules: ModuleConfig[]
  allModules: ModuleConfig[]
  activeModuleId?: string
  onSelectModule: (module: ModuleConfig) => void
  onBrandClick: () => void
  onOpenProfile: () => void
  onSignOut: () => void
}

interface RailModuleButtonProps {
  module: ModuleConfig
  isActive: boolean
  onSelect: (module: ModuleConfig) => void
}

function RailModuleButton({
  module,
  isActive,
  onSelect,
}: Readonly<RailModuleButtonProps>) {
  const badgeText = formatBadgeCount(module.badgeCount)
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant={isActive ? "secondary" : "ghost"}
            size="icon-lg"
            onClick={() => onSelect(module)}
            aria-label={module.name}
            aria-current={isActive ? "page" : undefined}
            className="relative"
          />
        }
      >
        <AppIcon name={module.icon} />
        {badgeText && (
          <Badge
            variant="destructive"
            className="pointer-events-none absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]"
          >
            {badgeText}
          </Badge>
        )}
      </TooltipTrigger>
      <TooltipContent side="right">{module.name}</TooltipContent>
    </Tooltip>
  )
}

function RailAccountMenu({
  user,
  onOpenProfile,
  onSignOut,
}: Readonly<{
  user: UserProfile
  onOpenProfile: () => void
  onSignOut: () => void
}>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full"
            aria-label={`Account menu for ${user.name}`}
          />
        }
      >
        <Avatar size="default">
          {user.avatarUrl && (
            <AvatarImage src={user.avatarUrl} alt={user.name} />
          )}
          <AvatarFallback>{user.initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" sideOffset={10}>
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {user.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {user.email}
              </span>
              <span className="text-[11px] text-muted-foreground/80">
                {user.role}
              </span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onOpenProfile}>
          <UserIcon />
          <span>My Profile</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
          <LogOutIcon />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RailBrandButton({
  tenant,
  onBrandClick,
}: Readonly<{
  tenant: TenantInfo
  onBrandClick: () => void
}>) {
  return (
    <div className="flex h-12 w-full shrink-0 items-center justify-center border-b">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              onClick={onBrandClick}
              aria-label={tenant.name}
              className="p-0 hover:bg-transparent hover:opacity-85"
            />
          }
        >
          <BrandLogo variant="icon" surface="filled" size="sm" tenantId={tenant.id} alt={tenant.name} className="size-full" />
        </TooltipTrigger>
        <TooltipContent side="right">{tenant.name}</TooltipContent>
      </Tooltip>
    </div>
  )
}

export function DesktopMiniRail({
  tenant,
  user,
  railModules,
  allModules,
  activeModuleId,
  onSelectModule,
  onBrandClick,
  onOpenProfile,
  onSignOut,
}: Readonly<DesktopMiniRailProps>) {
  const [moreOpen, setMoreOpen] = React.useState(false)

  const handleSelectFromPopover = React.useCallback(
    (mod: ModuleConfig) => {
      setMoreOpen(false)
      onSelectModule(mod)
    },
    [onSelectModule]
  )

  return (
    <aside
      aria-label="Primary modules"
      className="flex h-full w-14 shrink-0 flex-col items-center justify-between bg-transparent pb-2.5"
    >
      <div className="flex w-full flex-col items-center">
        <RailBrandButton tenant={tenant} onBrandClick={onBrandClick} />

        <nav className="flex flex-col items-center gap-1.5 pt-2.5">
          {railModules.map((mod) => (
            <RailModuleButton
              key={mod.id}
              module={mod}
              isActive={mod.id === activeModuleId}
              onSelect={onSelectModule}
            />
          ))}

          <Popover open={moreOpen} onOpenChange={setMoreOpen}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <PopoverTrigger
                    render={
                      <Button
                        variant={moreOpen ? "secondary" : "ghost"}
                        size="icon-lg"
                        aria-label="All modules"
                      />
                    }
                  />
                }
              >
                <MoreHorizontalIcon />
              </TooltipTrigger>
              <TooltipContent side="right">All modules</TooltipContent>
            </Tooltip>
            <PopoverContent
              side="right"
              align="start"
              sideOffset={10}
              className="w-[26rem] p-0"
            >
              <AllModulesView
                tenant={tenant}
                modules={allModules}
                activeModuleId={activeModuleId}
                onSelectModule={handleSelectFromPopover}
                onClose={() => setMoreOpen(false)}
                compact
              />
            </PopoverContent>
          </Popover>
        </nav>
      </div>

      <div className="flex flex-col items-center gap-2">
        <RailAccountMenu user={user} onOpenProfile={onOpenProfile} onSignOut={onSignOut} />
      </div>
    </aside>
  )
}
