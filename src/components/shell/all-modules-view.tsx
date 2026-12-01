import * as React from "react"
import { CheckIcon, SearchIcon, XIcon } from "lucide-react"
import type {
  ModuleCategory,
  ModuleConfig,
  TenantInfo,
} from "@/adapters/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount, getModuleSummary } from "@/lib/shell-utils"

const CATEGORY_META: Array<{ key: ModuleCategory; label: string }> = [
  { key: "workspace", label: "WORKSPACE" },
  { key: "pinned", label: "PINNED" },
  { key: "more", label: "MORE" },
]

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

export function AllModulesView({
  tenant,
  modules,
  activeModuleId,
  onSelectModule,
  onClose,
  compact = false,
  isExpanded = true,
  onRequestExpand,
}: AllModulesViewProps) {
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

  const normalizedQuery = query.trim().toLowerCase()

  const filteredModules = React.useMemo(() => {
    if (!normalizedQuery) {
      return modules
    }
    return modules.filter(
      (mod) =>
        mod.name.toLowerCase().includes(normalizedQuery) ||
        mod.sections.some(
          (section) =>
            section.label.toLowerCase().includes(normalizedQuery) ||
            section.items.some((item) =>
              item.label.toLowerCase().includes(normalizedQuery)
            )
        )
    )
  }, [modules, normalizedQuery])

  const grouped = React.useMemo(
    () =>
      CATEGORY_META.map((cat) => ({
        ...cat,
        items: filteredModules.filter((m) => m.category === cat.key),
      })).filter((group) => group.items.length > 0),
    [filteredModules]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 px-4 pt-3 pb-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold leading-none">
              All modules
            </h2>
            <Badge variant="secondary">{modules.length}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {tenant.name} · {tenant.authorizedModulesCount} authorized modules
          </p>
        </div>
        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close all modules"
          >
            <XIcon />
          </Button>
        )}
      </div>

      <div className="shrink-0 px-4 pb-3">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter modules..."
            aria-label="Filter modules"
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
                <EmptyTitle>No modules found</EmptyTitle>
                <EmptyDescription>
                  No authorized modules match &ldquo;{query}&rdquo;.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            grouped.map((group, groupIndex) => (
              <div key={group.key} className="flex flex-col gap-2.5">
                {groupIndex > 0 && <Separator />}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground">
                    {group.label}
                  </span>
                  <Badge variant="outline">{group.items.length}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {group.items.map((mod) => {
                    const isActive = mod.id === activeModuleId
                    const badgeText = formatBadgeCount(mod.badgeCount)
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => onSelectModule(mod)}
                        className="text-left outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
                      >
                        <Card
                          size="sm"
                          className={
                            isActive
                              ? "h-full ring-2 ring-primary bg-accent/50"
                              : "h-full hover:bg-muted/50 transition-colors"
                          }
                        >
                          <CardContent className="flex h-full flex-col gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <Button
                                render={<span />}
                                nativeButton={false}
                                variant={isActive ? "default" : "secondary"}
                                size="icon"
                                aria-hidden="true"
                              >
                                <AppIcon name={mod.icon} />
                              </Button>

                              <div className="flex items-center gap-1">
                                {badgeText && (
                                  <Badge variant="destructive">
                                    {badgeText}
                                  </Badge>
                                )}
                                {isActive && (
                                  <Badge variant="secondary">
                                    <CheckIcon />
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex min-w-0 flex-col gap-0.5">
                              <span className="truncate text-sm font-medium">
                                {mod.name}
                              </span>
                              <span className="truncate text-xs text-muted-foreground">
                                {getModuleSummary(mod)}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
