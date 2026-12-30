import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SearchIcon, ZapIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"

function filterDescriptorGroups(
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>,
  query: string,
  onlyTriggers: boolean
) {
  return categorizedDescriptors
    .map((group) => ({
      category: group.category,
      items: group.items.filter((item) => {
        if (onlyTriggers && item.kind !== "Trigger") return false
        if (!query) return true
        return `${item.displayName ?? ""} ${item.typeName ?? ""} ${item.category ?? ""}`
          .toLowerCase()
          .includes(query)
      }),
    }))
    .filter((g) => g.items.length > 0)
}

function PickerGroupList({
  groups,
  onPick,
}: Readonly<{
  groups: Array<{ category: string; items: ActivityDescriptor[] }>
  onPick: (desc: ActivityDescriptor) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (groups.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {workflowT("workflows.text.no_matching_activities_found", {
          defaultValue: "No matching activities found.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <div key={group.category} className="flex flex-col gap-1">
          <div className="px-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {group.category}
          </div>
          {group.items.map((desc) => {
            const visual = resolveCategoryVisual(desc.category, desc.kind)
            return (
              <button
                key={desc.typeName}
                type="button"
                onClick={() => onPick(desc)}
                className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <CategoryIcon
                  iconKey={visual.iconKey}
                  className={`size-3.5 shrink-0 ${visual.iconTextClass}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">
                    {desc.displayName || desc.name || desc.typeName}
                  </div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    {desc.typeName}
                  </div>
                </div>
                {desc.kind === "Trigger" && (
                  <ZapIcon className="size-3 shrink-0 text-emerald-500" />
                )}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function ActivityPickerDialog({
  open,
  title,
  preferTriggers,
  categorizedDescriptors,
  onOpenChange,
  onPick,
}: Readonly<{
  open: boolean
  title: string
  preferTriggers?: boolean
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  onOpenChange: (open: boolean) => void
  onPick: (desc: ActivityDescriptor) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [search, setSearch] = React.useState("")
  const [onlyTriggers, setOnlyTriggers] = React.useState(Boolean(preferTriggers))
  const groups = React.useMemo(
    () => filterDescriptorGroups(categorizedDescriptors, search.trim().toLowerCase(), onlyTriggers),
    [categorizedDescriptors, onlyTriggers, search]
  )

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (next) setOnlyTriggers(Boolean(preferTriggers))
        onOpenChange(next)
      }}
      title={workflowT("workflowsUi.studio.activityPicker.selectTitle", { title })}
      description={workflowT(
        "workflows.text.choose_an_elsa_activity_descriptor_to_assign_to_this_slot",
        { defaultValue: "Choose an Elsa activity descriptor to assign to this slot." }
      )}
    >
      <div className="flex max-h-[60dvh] flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={workflowT("workflows.text.search_activities", {
                defaultValue: "Search activities...",
              })}
              className="h-8 pl-8 text-xs"
            />
          </div>
          {preferTriggers && (
            <Button
              type="button"
              size="sm"
              variant={onlyTriggers ? "default" : "outline"}
              className="h-8 shrink-0 text-xs"
              onClick={() => setOnlyTriggers((v) => !v)}
            >
              <ZapIcon className="size-3" />
              {workflowT("workflows.text.triggers", { defaultValue: "Triggers" })}
            </Button>
          )}
        </div>
        <ScrollArea className="min-h-0 flex-1 overflow-y-auto pr-1">
          <PickerGroupList
            groups={groups}
            onPick={(desc) => {
              onPick(desc)
              onOpenChange(false)
            }}
          />
        </ScrollArea>
      </div>
    </WorkflowResponsiveModal>
  )
}
