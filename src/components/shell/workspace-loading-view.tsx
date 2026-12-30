import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export interface WorkspaceLoadingViewProps {
  label?: string
  labelKey?: string
}

export function WorkspaceLoadingView({ label, labelKey }: Readonly<WorkspaceLoadingViewProps>) {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6 animate-in fade-in-0 duration-200"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Skeleton className="h-5 w-44 max-w-full" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-3.5" />
          <span>{labelKey ? t(labelKey) : (label ?? t("shell.workspaceLoading"))}</span>
        </div>
      </div>

      <Separator />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-20" />
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-14" />
          </CardHeader>
        </Card>
      </div>

      <Card className="flex-1">
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3.5 w-56" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-5/6" />
          <Skeleton className="h-10 w-4/5" />
        </CardContent>
      </Card>
    </div>
  )
}
