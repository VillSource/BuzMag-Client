import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { LayoutGridIcon } from "lucide-react"
import type { ModuleConfig, TenantInfo } from "@/adapters/types"
import { AllModulesView } from "@/components/shell/all-modules-view"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Separator } from "@/components/ui/separator"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount } from "@/lib/shell-utils"

const MOBILE_DRAWER_DEFAULT_SNAP = 0.65
const MOBILE_DRAWER_FULL_SNAP = 1
const MOBILE_DRAWER_SNAP_POINTS = [MOBILE_DRAWER_DEFAULT_SNAP, MOBILE_DRAWER_FULL_SNAP]

export interface MobileBottomDockProps {
  tenant: TenantInfo
  dockModules: ModuleConfig[]
  allModules: ModuleConfig[]
  activeModuleId?: string
  onSelectModule: (module: ModuleConfig) => void
}

interface MobileDockButtonProps {
  module: ModuleConfig
  isActive: boolean
  onSelect: (module: ModuleConfig) => void
}

function MobileDockButton({ module, isActive, onSelect }: Readonly<MobileDockButtonProps>) {
  const badgeText = formatBadgeCount(module.badgeCount)
  return (
    <Button
      variant={isActive ? "secondary" : "ghost"}
      onClick={() => onSelect(module)}
      aria-current={isActive ? "page" : undefined}
      className="relative h-12 flex-col gap-0.5 px-2 py-1.5"
    >
      <span className="relative flex items-center justify-center">
        <AppIcon name={module.icon} className="size-4" />
        {badgeText && (
          <Badge
            variant="destructive"
            className="pointer-events-none absolute -top-2 -right-3 h-4 min-w-4 px-1 text-[10px]"
          >
            {badgeText}
          </Badge>
        )}
      </span>
      <span className="max-w-full truncate text-[11px] leading-tight">{module.name}</span>
    </Button>
  )
}

export function MobileBottomDock({
  tenant,
  dockModules,
  allModules,
  activeModuleId,
  onSelectModule,
}: Readonly<MobileBottomDockProps>) {
  const { t } = useTranslation()
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [activeSnapPoint, setActiveSnapPoint] = React.useState<number | string | null>(
    MOBILE_DRAWER_DEFAULT_SNAP
  )

  const isActiveInMore =
    Boolean(activeModuleId) && !dockModules.some((mod) => mod.id === activeModuleId)

  const handleOpenChange = React.useCallback((nextOpen: boolean) => {
    setDrawerOpen(nextOpen)
    if (nextOpen) {
      setActiveSnapPoint(MOBILE_DRAWER_DEFAULT_SNAP)
    }
  }, [])

  const handleExpandDrawer = React.useCallback(() => {
    setActiveSnapPoint((current) =>
      current === MOBILE_DRAWER_FULL_SNAP ? current : MOBILE_DRAWER_FULL_SNAP
    )
  }, [])

  const handleSelectFromDrawer = React.useCallback(
    (mod: ModuleConfig) => {
      setDrawerOpen(false)
      onSelectModule(mod)
    },
    [onSelectModule]
  )

  return (
    <div className="shrink-0 border-t bg-background/95 px-3 py-2 backdrop-blur-sm">
      <nav
        aria-label={t("shell.mobileDock")}
        className="mx-auto flex max-w-md items-center gap-1 rounded-2xl border bg-card p-1.5 shadow-sm"
      >
        <div className="grid flex-1 auto-cols-fr grid-flow-col gap-1">
          {dockModules.map((mod) => (
            <MobileDockButton
              key={mod.id}
              module={mod}
              isActive={mod.id === activeModuleId}
              onSelect={onSelectModule}
            />
          ))}
        </div>

        <Separator orientation="vertical" className="mx-0.5 h-8 self-center" />

        <Drawer
          open={drawerOpen}
          onOpenChange={handleOpenChange}
          swipeDirection="down"
          snapPoints={MOBILE_DRAWER_SNAP_POINTS}
          snapPoint={activeSnapPoint}
          onSnapPointChange={setActiveSnapPoint}
          showSwipeHandle
        >
          <DrawerTrigger
            render={
              <Button
                variant={isActiveInMore || drawerOpen ? "secondary" : "ghost"}
                className="h-12 min-w-16 flex-col gap-0.5 px-3 py-1.5"
              />
            }
          >
            <LayoutGridIcon className="size-4" />
            <span className="text-[11px] leading-tight">{t("chat.all")}</span>
          </DrawerTrigger>

          <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-1rem)]">
            <DrawerHeader className="sr-only">
              <DrawerTitle>{t("shell.allModules")}</DrawerTitle>
              <DrawerDescription>
                Browse and filter all authorized modules in {tenant.name}.
              </DrawerDescription>
            </DrawerHeader>
            <AllModulesView
              tenant={tenant}
              modules={allModules}
              activeModuleId={activeModuleId}
              isExpanded={activeSnapPoint === MOBILE_DRAWER_FULL_SNAP}
              onRequestExpand={handleExpandDrawer}
              onSelectModule={handleSelectFromDrawer}
              onClose={() => setDrawerOpen(false)}
            />
          </DrawerContent>
        </Drawer>
      </nav>
    </div>
  )
}
