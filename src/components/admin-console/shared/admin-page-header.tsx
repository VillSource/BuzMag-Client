import type * as React from "react"
import { Badge } from "@/components/ui/badge"
import { useIsMobile } from "@/hooks/use-mobile"

export interface AdminPageHeaderProps {
  title: string
  description: string
  count?: number
  action?: React.ReactNode
}

export function AdminPageHeader({
  title,
  description,
  count,
  action,
}: Readonly<AdminPageHeaderProps>) {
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
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
