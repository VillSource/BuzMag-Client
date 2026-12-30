import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import type { ModuleConfig, ModuleMenuItem, ModuleSection } from "@/adapters/types"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { AppIcon } from "@/lib/icon-registry"

export interface WorkspacePlaceholderProps {
  module: ModuleConfig
  section?: ModuleSection
  menu?: ModuleMenuItem
  pathname: string
}

function buildWorkspaceMeta(
  moduleId: string,
  t: TFunction,
  section?: ModuleSection,
  menu?: ModuleMenuItem
) {
  const parts = [t("coreUi.shell.placeholder.moduleMeta", { id: moduleId })]
  if (section) {
    parts.push(t("coreUi.shell.placeholder.sectionMeta", { id: section.id }))
  }
  if (menu) {
    parts.push(t("coreUi.shell.placeholder.viewMeta", { id: menu.id }))
  }
  return parts.join(" · ")
}

function getWorkspaceDetails(
  module: ModuleConfig,
  t: TFunction,
  section?: ModuleSection,
  menu?: ModuleMenuItem
) {
  const fallbackDescription = menu
    ? t("coreUi.shell.placeholder.descriptionWithMenu", {
        module: module.name,
        menu: menu.label,
      })
    : t("coreUi.shell.placeholder.description", { module: module.name })

  return {
    icon: menu?.icon ?? module.icon,
    title: menu ? `${module.name} — ${menu.label}` : module.name,
    description: menu?.description ?? fallbackDescription,
    cardTitle: t("coreUi.shell.placeholder.cardTitle", { name: menu?.label ?? module.name }),
    cardDescription: buildWorkspaceMeta(module.id, t, section, menu),
  }
}

export function WorkspacePlaceholder({
  module,
  section,
  menu,
  pathname,
}: Readonly<WorkspacePlaceholderProps>) {
  const { t } = useTranslation()
  const details = getWorkspaceDetails(module, t, section, menu)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted">
            <AppIcon name={details.icon} className="size-5" />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold leading-tight">{details.title}</h1>
              {section && <Badge variant="secondary">{section.label}</Badge>}
              <Badge variant="outline">{pathname}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{details.description}</p>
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
          <CardTitle>{details.cardTitle}</CardTitle>
          <CardDescription>{details.cardDescription}</CardDescription>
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
