import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { BellIcon, MoonIcon, PanelLeftOpenIcon, SearchIcon, SunIcon } from "lucide-react"
import type { ModuleConfig, ModuleMenuItem } from "@/adapters/types"
import type { ThemeMode } from "@/components/theme-context"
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
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { AppIcon } from "@/lib/icon-registry"

interface DesktopBreadcrumbProps {
  activeModule?: ModuleConfig
  activeMenu?: ModuleMenuItem
  onSelectModuleRoot: () => void
}

function DesktopBreadcrumb({
  activeModule,
  activeMenu,
  onSelectModuleRoot,
}: Readonly<DesktopBreadcrumbProps>) {
  if (!activeModule) {
    return null
  }

  const showMenuCrumb = Boolean(activeMenu) && !activeModule.fullWorkspace

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="min-w-0">
          {showMenuCrumb ? (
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

        {showMenuCrumb && activeMenu && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate font-medium">{activeMenu.label}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export interface DesktopTopActionBarProps {
  activeModule?: ModuleConfig
  activeMenu?: ModuleMenuItem
  showExpandSecondaryNav: boolean
  unreadBadge?: string | null
  isLoading: boolean
  theme: ThemeMode
  onExpandSecondaryNav: () => void
  onSelectModuleRoot: () => void
  onOpenSearch: () => void
  onToggleTheme: () => void
  onOpenNotifications: () => void
}

export function DesktopTopActionBar({
  activeModule,
  activeMenu,
  showExpandSecondaryNav,
  unreadBadge,
  isLoading,
  theme,
  onExpandSecondaryNav,
  onSelectModuleRoot,
  onOpenSearch,
  onToggleTheme,
  onOpenNotifications,
}: Readonly<DesktopTopActionBarProps>) {
  const { t } = useTranslation()
  const isDark = theme === "dark"

  return (
    <header className="grid h-12 shrink-0 grid-cols-[1fr_minmax(18rem,26rem)_1fr] items-center gap-3 border-b bg-background px-4">
      <div className="flex min-w-0 items-center gap-2">
        {showExpandSecondaryNav && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onExpandSecondaryNav}
            aria-label={t("shell.expandMenu")}
          >
            <PanelLeftOpenIcon />
          </Button>
        )}

        <DesktopBreadcrumb
          activeModule={activeModule}
          activeMenu={activeMenu}
          onSelectModuleRoot={onSelectModuleRoot}
        />

        {isLoading && (
          <Spinner
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-label={t("shell.loadingPage")}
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
          <span className="truncate">{t("shell.search")}</span>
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
          aria-label={t(isDark ? "shell.lightMode" : "shell.darkMode")}
        >
          {isDark ? <SunIcon /> : <MoonIcon />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenNotifications}
          aria-label={t("shell.openNotifications")}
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
