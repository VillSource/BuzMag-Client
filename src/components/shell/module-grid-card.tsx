import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { CheckIcon } from "lucide-react"
import type { ModuleConfig } from "@/adapters/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AppIcon } from "@/lib/icon-registry"
import { formatBadgeCount, getModuleSummary } from "@/lib/shell-utils"

export interface ModuleGridCardProps {
  module: ModuleConfig
  isActive: boolean
  onSelect: (module: ModuleConfig) => void
}

export function ModuleGridCard({ module, isActive, onSelect }: Readonly<ModuleGridCardProps>) {
  const { t } = useTranslation()
  const badgeText = formatBadgeCount(module.badgeCount)

  return (
    <button
      type="button"
      onClick={() => onSelect(module)}
      className="rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        size="sm"
        className={
          isActive
            ? "h-full bg-accent/50 ring-2 ring-primary"
            : "h-full transition-colors hover:bg-muted/50"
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
              <AppIcon name={module.icon} />
            </Button>

            <div className="flex items-center gap-1">
              {badgeText && <Badge variant="destructive">{badgeText}</Badge>}
              {isActive && (
                <Badge variant="secondary">
                  <CheckIcon />
                </Badge>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">{module.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {getModuleSummary(module, t)}
            </span>
          </div>
        </CardContent>
      </Card>
    </button>
  )
}
