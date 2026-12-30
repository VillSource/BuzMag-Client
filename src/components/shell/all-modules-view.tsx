import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"
import type { ModuleCategory, ModuleConfig, TenantInfo } from "@/adapters/types"
import { ModuleGridCard } from "@/components/shell/module-grid-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"

const CATEGORY_META: Array<{ key: ModuleCategory; label: string }> = [
  { key: "workspace", label: "WORKSPACE" },
  { key: "pinned", label: "PINNED" },
  { key: "more", label: "MORE" },
]

function filterModulesByQuery(modules: ModuleConfig[], query: string) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return modules
  }
  return modules.filter(
    (mod) =>
      mod.name.toLowerCase().includes(normalized) ||
      mod.sections.some(
        (section) =>
          section.label.toLowerCase().includes(normalized) ||
          section.items.some((item) => item.label.toLowerCase().includes(normalized))
      )
  )
}

function groupModulesByCategory(modules: ModuleConfig[]) {
  return CATEGORY_META.map((cat) => ({
    key: cat.key,
    label: cat.label,
    items: modules.filter((mod) => mod.category === cat.key),
  })).filter((group) => group.items.length > 0)
}

export interface AllModulesViewProps {
  tenant: TenantInfo
  modules: ModuleConfig[]
  activeModuleId?: string
  onSelectModule: (module: ModuleConfig) => void
  onClose?: () => void
  compact?: boolean
  isExpanded?: boolean
  onRequestExpand?: () => void
}

interface ModuleCategoryGroupProps {
  label: string
  items: ModuleConfig[]
  showSeparator: boolean
  activeModuleId?: string
  onSelectModule: (module: ModuleConfig) => void
}

function ModuleCategoryGroup({
  label,
  items,
  showSeparator,
  activeModuleId,
  onSelectModule,
}: Readonly<ModuleCategoryGroupProps>) {
  return (
    <div className="flex flex-col gap-2.5">
      {showSeparator && <Separator />}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wider text-muted-foreground">{label}</span>
        <Badge variant="outline">{items.length}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {items.map((mod) => (
          <ModuleGridCard
            key={mod.id}
            module={mod}
            isActive={mod.id === activeModuleId}
            onSelect={onSelectModule}
          />
        ))}
      </div>
    </div>
  )
}

function AllModulesHeader({
  tenant,
  moduleCount,
  onClose,
}: Readonly<{
  tenant: TenantInfo
  moduleCount: number
  onClose?: () => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex shrink-0 items-start justify-between gap-2 px-4 pt-3 pb-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold leading-none">{t("shell.allModules")}</h2>
          <Badge variant="secondary">{moduleCount}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {tenant.name} · {t("shell.authorizedModules", { count: tenant.authorizedModulesCount })}
        </p>
      </div>
      {onClose && (
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("shell.closeAll")}>
          <XIcon />
        </Button>
      )}
    </div>
  )
}

export function AllModulesView({
  tenant,
  modules,
  activeModuleId,
  onSelectModule,
  onClose,
  compact = false,
  isExpanded = true,
  onRequestExpand,
}: Readonly<AllModulesViewProps>) {
  const { t } = useTranslation()
  const [query, setQuery] = React.useState("")
  const lastScrollTopRef = React.useRef(0)

  const handleScrollCapture = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      if (!onRequestExpand || isExpanded) {
        return
      }
      const target = event.target
      if (!(target instanceof HTMLElement)) {
        return
      }
      const { scrollTop, clientHeight, scrollHeight } = target
      const isScrollingDown = scrollTop > lastScrollTopRef.current
      lastScrollTopRef.current = scrollTop

      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 64
      if ((isScrollingDown && scrollTop > 20) || isNearBottom) {
        onRequestExpand()
      }
    },
    [isExpanded, onRequestExpand]
  )

  const grouped = React.useMemo(
    () => groupModulesByCategory(filterModulesByQuery(modules, query)),
    [modules, query]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AllModulesHeader tenant={tenant} moduleCount={modules.length} onClose={onClose} />

      <div className="shrink-0 px-4 pb-3">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("shell.filterPlaceholder")}
            aria-label={t("shell.filterModules")}
          />
        </InputGroup>
      </div>

      <ScrollArea
        onScrollCapture={handleScrollCapture}
        className={compact ? "h-96 min-h-0" : "min-h-0 flex-1"}
      >
        <div className="flex flex-col gap-4 px-4 pb-10">
          {grouped.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{t("shell.noModules")}</EmptyTitle>
                <EmptyDescription>{t("shell.noModulesMatch", { query })}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            grouped.map((group, groupIndex) => (
              <ModuleCategoryGroup
                key={group.key}
                label={t(`shell.${group.key}`)}
                items={group.items}
                showSeparator={groupIndex > 0}
                activeModuleId={activeModuleId}
                onSelectModule={onSelectModule}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
