import type * as React from "react"
import { ArrowLeftIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"

export interface OrgPageHeaderProps {
  title: string
  description: string
  count?: number
  action?: React.ReactNode
}

export function OrgPageHeader({
  title,
  description,
  count,
  action,
}: Readonly<OrgPageHeaderProps>) {
  const isMobile = useIsMobile()
  if (isMobile) {
    return null
  }

  return (
    <div className="flex items-center justify-between gap-4 border-b px-6 py-3.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold tracking-tight">{title}</h1>
          {typeof count === "number" && (
            <Badge variant="secondary" className="tabular-nums">
              {count}
            </Badge>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">{description}</p>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

export interface OrgDetailPageHeaderProps {
  backLabel: string
  onBack: () => void
  title: string
  subtitle?: string
  badges?: React.ReactNode
  actions?: React.ReactNode
}

export function OrgDetailPageHeader({
  backLabel,
  onBack,
  title,
  subtitle,
  badges,
  actions,
}: Readonly<OrgDetailPageHeaderProps>) {
  return (
    <div className="flex flex-col gap-3 border-b px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex min-w-0 flex-col gap-1">
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 h-7 px-2 text-xs text-muted-foreground"
            onClick={onBack}
          >
            <ArrowLeftIcon className="size-3.5" />
            {backLabel}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-base font-semibold tracking-tight md:text-lg">
            {title}
          </h1>
          {badges}
        </div>
        {subtitle && (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}
