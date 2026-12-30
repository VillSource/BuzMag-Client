import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronDownIcon, PanelLeftCloseIcon } from "lucide-react"
import type { ModuleConfig, ModuleSection } from "@/adapters/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Kbd } from "@/components/ui/kbd"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount, getModuleSummary } from "@/lib/shell-utils"

export interface DesktopSecondaryNavProps {
  module: ModuleConfig
  activeMenuId?: string
  onSelectMenu: (menuId: string) => void
  onCollapse: () => void
}

interface SecondaryNavSectionProps {
  section: ModuleSection
  isOpen: boolean
  activeMenuId?: string
  onOpenChange: (open: boolean) => void
  onSelectMenu: (menuId: string) => void
}

function SecondaryNavSection({
  section,
  isOpen,
  activeMenuId,
  onOpenChange,
  onSelectMenu,
}: Readonly<SecondaryNavSectionProps>) {
  return (
    <Collapsible open={isOpen} onOpenChange={onOpenChange}>
      <CollapsibleTrigger className="flex h-7 w-full items-center justify-between rounded-md px-2 text-xs font-medium tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <span className="truncate">{section.label}</span>
        <ChevronDownIcon
          className={
            isOpen ? "size-3.5 transition-transform" : "size-3.5 -rotate-90 transition-transform"
          }
        />
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-1 flex flex-col gap-0.5">
        {section.items.map((item) => {
          const isActive = item.id === activeMenuId
          const badgeText = formatBadgeCount(item.badgeCount)
          return (
            <Button
              key={item.id}
              variant={isActive ? "secondary" : "ghost"}
              size="default"
              onClick={() => onSelectMenu(item.id)}
              aria-current={isActive ? "page" : undefined}
              className="w-full justify-start"
            >
              <AppIcon name={item.icon} />
              <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
              {badgeText && <Badge variant="secondary">{badgeText}</Badge>}
            </Button>
          )
        })}
      </CollapsibleContent>
    </Collapsible>
  )
}

export function DesktopSecondaryNav({
  module,
  activeMenuId,
  onSelectMenu,
  onCollapse,
}: Readonly<DesktopSecondaryNavProps>) {
  const { t } = useTranslation()
  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>({})

  return (
    <aside
      aria-label={t("coreUi.shell.moduleNavigation", { name: module.name })}
      className="flex h-full w-60 shrink-0 flex-col border-r bg-background"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            render={<span />}
            nativeButton={false}
            variant="secondary"
            size="icon"
            aria-hidden="true"
          >
            <AppIcon name={module.icon} />
          </Button>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold leading-tight">{module.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {getModuleSummary(module, t)}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onCollapse}
          aria-label={t("shell.collapseMenu")}
        >
          <PanelLeftCloseIcon />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 px-2 py-1">
          {module.sections.map((section) => {
            const sectionKey = `${module.id}:${section.id}`
            const isOpen = openSections[sectionKey] ?? section.defaultOpen ?? true
            return (
              <SecondaryNavSection
                key={section.id}
                section={section}
                isOpen={isOpen}
                activeMenuId={activeMenuId}
                onOpenChange={(open) =>
                  setOpenSections((prev) => ({ ...prev, [sectionKey]: open }))
                }
                onSelectMenu={onSelectMenu}
              />
            )
          })}
        </div>
      </ScrollArea>

      <Separator />
      <div className="shrink-0 p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCollapse}
          className="w-full justify-between text-muted-foreground"
        >
          <span className="flex items-center gap-2">
            <PanelLeftCloseIcon />
            <span>{t("shell.collapseMenu")}</span>
          </span>
          <Kbd>⌘B</Kbd>
        </Button>
      </div>
    </aside>
  )
}
