import type {
  ModuleConfig,
  ModuleMenuItem,
  ModuleSection,
} from "@/adapters/types"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { AppIcon } from "@/lib/icon-registry"

export interface WorkspacePlaceholderProps {
  module: ModuleConfig
  section?: ModuleSection
  menu?: ModuleMenuItem
  pathname: string
}

export function WorkspacePlaceholder({
  module,
  section,
  menu,
  pathname,
}: WorkspacePlaceholderProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted">
            <AppIcon name={menu?.icon ?? module.icon} className="size-5" />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold leading-tight">
                {menu ? `${module.name} — ${menu.label}` : module.name}
              </h1>
              {section && <Badge variant="secondary">{section.label}</Badge>}
              <Badge variant="outline">{pathname}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {menu?.description ??
                `Active workspace placeholder for ${module.name}${menu ? ` / ${menu.label}` : ""}.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-28" />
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
          <CardTitle>{menu?.label ?? module.name} Workspace</CardTitle>
          <CardDescription>
            Module: {module.id}
            {section ? ` · Section: ${section.id}` : ""}
            {menu ? ` · View: ${menu.id}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="ml-auto h-8 w-24" />
          </div>
          <Separator />
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-10 w-3/4" />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Skeleton className="h-10 w-5/6" />
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-10 w-3/4" />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Skeleton className="h-10 w-4/5" />
              <Skeleton className="h-10 w-3/5" />
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
