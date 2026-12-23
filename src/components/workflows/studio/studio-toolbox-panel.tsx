import * as React from "react"
import { cn } from "cn"
import { GripVerticalIcon, PlusIcon, SearchIcon, ZapIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ELSA_ACTIVITY_DRAG_MIME } from "@/components/workflows/canvas/workflow-flow-canvas"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"

export interface StudioToolboxPanelProps {
  categorizedDescriptors: Array<{
    category: string
    items: ActivityDescriptor[]
  }>
  isLoading?: boolean
  readOnly?: boolean
  onAddActivity: (descriptor: ActivityDescriptor) => void
}

type KindFilter = "all" | "triggers" | "actions"

function matchesDescriptorFilter(
  desc: ActivityDescriptor,
  query: string,
  kindFilter: KindFilter
): boolean {
  if (kindFilter === "triggers" && desc.kind !== "Trigger") return false
  if (kindFilter === "actions" && desc.kind === "Trigger") return false
  if (!query) return true
  const haystack =
    `${desc.displayName ?? ""} ${desc.typeName ?? ""} ${desc.description ?? ""} ${desc.category ?? ""}`.toLowerCase()
  return haystack.includes(query)
}

function ToolboxActivityCard({
  descriptor,
  readOnly,
  onAddActivity,
}: {
  descriptor: ActivityDescriptor
  readOnly?: boolean
  onAddActivity: (descriptor: ActivityDescriptor) => void
}) {
  const visual = resolveCategoryVisual(descriptor.category, descriptor.kind)
  const title =
    descriptor.displayName || descriptor.name || descriptor.typeName || "Step"

  return (
    <div
      draggable={!readOnly}
      onDragStart={(event) => {
        if (!descriptor.typeName) return
        event.dataTransfer.setData(ELSA_ACTIVITY_DRAG_MIME, descriptor.typeName)
        event.dataTransfer.effectAllowed = "move"
      }}
      onClick={() => {
        if (!readOnly) onAddActivity(descriptor)
      }}
      className={cn(
        "group flex cursor-pointer items-start gap-2 rounded-xl border bg-card p-2.5 text-left transition-all hover:border-primary/40 hover:shadow-xs",
        readOnly && "pointer-events-none opacity-60"
      )}
    >
      <GripVerticalIcon className="mt-0.5 hidden size-3.5 shrink-0 text-muted-foreground/50 md:block" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <CategoryIcon
            iconKey={visual.iconKey}
            className={cn("size-3.5 shrink-0", visual.iconTextClass)}
          />
          <span className="truncate text-xs font-semibold">{title}</span>
          {descriptor.kind === "Trigger" && (
            <ZapIcon className="size-3 shrink-0 text-emerald-500" />
          )}
        </div>
        {descriptor.description && (
          <p className="mt-0.5 line-clamp-2 break-words text-[11px] leading-snug text-muted-foreground">
            {descriptor.description}
          </p>
        )}
      </div>
      <PlusIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-70 group-hover:text-primary group-hover:opacity-100" />
    </div>
  )
}

export function StudioToolboxPanel({
  categorizedDescriptors,
  isLoading,
  readOnly,
  onAddActivity,
}: StudioToolboxPanelProps) {
  const [search, setSearch] = React.useState("")
  const [kindFilter, setKindFilter] = React.useState<KindFilter>("all")
  const normalizedQuery = search.trim().toLowerCase()

  const filteredGroups = React.useMemo(
    () =>
      categorizedDescriptors
        .map((group) => ({
          category: group.category,
          items: group.items.filter((item) =>
            matchesDescriptorFilter(item, normalizedQuery, kindFilter)
          ),
        }))
        .filter((group) => group.items.length > 0),
    [categorizedDescriptors, kindFilter, normalizedQuery]
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex flex-col gap-2 border-b p-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Elsa activities..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-0.5 text-xs">
          {(["all", "triggers", "actions"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setKindFilter(tab)}
              className={cn(
                "rounded-md py-1 font-medium capitalize transition-colors",
                kindFilter === tab
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 p-3">
          {isLoading && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Loading activity descriptors...
            </p>
          )}
          {!isLoading && filteredGroups.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No matching activities found.
            </p>
          )}
          {filteredGroups.map((group) => {
            const visual = resolveCategoryVisual(group.category)
            return (
              <div key={group.category} className="flex flex-col gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5 px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <CategoryIcon
                    iconKey={visual.iconKey}
                    className={cn("size-3.5 shrink-0", visual.iconTextClass)}
                  />
                  <span className="min-w-0 truncate">{group.category}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px]">
                    {group.items.length}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {group.items.map((desc) => (
                    <ToolboxActivityCard
                      key={desc.typeName}
                      descriptor={desc}
                      readOnly={readOnly}
                      onAddActivity={onAddActivity}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
