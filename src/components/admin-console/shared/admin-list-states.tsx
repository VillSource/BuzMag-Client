import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { AlertCircleIcon, RefreshCwIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

const SKELETON_ROW_IDS = ["r1", "r2", "r3", "r4", "r5", "r6"]

export function AdminListSkeleton({ rows = 6 }: Readonly<{ rows?: number }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const items = SKELETON_ROW_IDS.slice(0, rows)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={_adminOrgT("adminConsole.text.k1774929048", { defaultValue: "Loading list" })}
    >
      <div className="flex flex-col divide-y md:hidden">
        {items.map((rowId, index) => (
          <div key={rowId} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <Skeleton className="mt-0.5 size-8 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className={index % 2 === 0 ? "h-4 w-36" : "h-4 w-28"} />
                <Skeleton className="h-3 w-44 max-w-full" />
                <div className="flex items-center gap-1.5 pt-0.5">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
            </div>
            <Skeleton className="size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>

      <div className="hidden flex-col md:flex">
        <div className="flex items-center gap-4 border-b px-4 py-2.5 md:px-6">
          <Skeleton className="h-4 w-[32%]" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="hidden h-4 w-24 lg:block" />
          <Skeleton className="ml-auto size-4" />
        </div>
        {items.map((rowId, index) => (
          <div
            key={rowId}
            className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0 md:px-6"
          >
            <div className="flex w-[32%] min-w-0 items-center gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className={index % 2 === 0 ? "h-3.5 w-32" : "h-3.5 w-40"} />
                <Skeleton className="h-3 w-44 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="hidden h-3.5 w-24 lg:block" />
            <Skeleton className="ml-auto size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminPanelError({
  message,
  onRetry,
}: Readonly<{
  message: string
  onRetry: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col items-start gap-2.5 p-4 text-sm">
      <div className="flex items-center gap-2 text-destructive">
        <AlertCircleIcon className="size-4 shrink-0" />
        <span>{message}</span>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCwIcon />
        {_adminOrgT("adminConsole.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
      </Button>
    </div>
  )
}

export function AdminErrorState({
  title,
  description,
  onRetry,
}: Readonly<{
  title: string
  description: string
  onRetry: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircleIcon className="text-destructive" />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCwIcon />
            {_adminOrgT("adminConsole.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: Readonly<{
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}>) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">{icon}</EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {action && <EmptyContent>{action}</EmptyContent>}
      </Empty>
    </div>
  )
}
