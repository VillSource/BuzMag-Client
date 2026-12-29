import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { GripVerticalIcon, PlusIcon, SearchIcon, WaypointsIcon, XIcon, ZapIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ELSA_ACTIVITY_DRAG_MIME,
  ELSA_STATE_DRAG_MIME,
} from "@/components/workflows/canvas/workflow-flow-canvas"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"
import type { ElsaWorkflowKind } from "@/lib/workflows/workflow-types"

export interface StudioToolboxPanelProps {
  activeKind?: ElsaWorkflowKind
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  isLoading?: boolean
  readOnly?: boolean
  insertAfterLabel?: string | null
  onClearInsertAfter?: () => void
  onAddState?: () => void
  onAddActivity: (descriptor: ActivityDescriptor) => void
}

type KindFilter = "all" | "triggers" | "actions"

function matchesFilter(desc: ActivityDescriptor, query: string, kindFilter: KindFilter): boolean {
  if (kindFilter === "triggers" && desc.kind !== "Trigger") return false
  if (kindFilter === "actions" && desc.kind === "Trigger") return false
  if (!query) return true
  return `${desc.displayName ?? ""} ${desc.typeName ?? ""} ${desc.description ?? ""} ${desc.category ?? ""}`
    .toLowerCase()
    .includes(query)
}

function AddStateToolboxCard({
  readOnly,
  onAddState,
}: Readonly<{ readOnly?: boolean; onAddState?: () => void }>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={readOnly}
        draggable={!readOnly}
        onDragStart={(event) => {
          event.dataTransfer.setData(ELSA_STATE_DRAG_MIME, "Elsa.State")
          event.dataTransfer.effectAllowed = "move"
        }}
        onClick={() => !readOnly && onAddState?.()}
        className={cn(
          "flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-primary/40 bg-primary/5 p-2.5 text-left transition-all hover:border-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          readOnly && "pointer-events-none opacity-60"
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <WaypointsIcon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold">
            {workflowT("workflows.text.add_state", { defaultValue: "Add State" })}
          </div>
          <p className="truncate text-[10px] text-muted-foreground">
            {workflowT("workflows.text.drag_or_click_to_add_a_state", {
              defaultValue: "Drag or click to add a state",
            })}
          </p>
        </div>
        <PlusIcon className="size-4 shrink-0 text-primary" />
      </button>
      <p className="px-1 text-[10px] leading-snug text-muted-foreground">
        {_resumeT("workflows.text.resume_21f0b23f7d", {
          defaultValue:
            "Select a state or transition to assign Entry, Exit, WHEN trigger, or THEN action slots.",
        })}
      </p>
    </div>
  )
}

function ToolboxCardMeta({
  descriptor,
  title,
  visual,
}: Readonly<{
  descriptor: ActivityDescriptor
  title: string
  visual: ReturnType<typeof resolveCategoryVisual>
}>) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <CategoryIcon
          iconKey={visual.iconKey}
          className={cn("size-3.5 shrink-0", visual.iconTextClass)}
        />
        <span className="truncate text-xs font-semibold">{title}</span>
        {descriptor.kind === "Trigger" && <ZapIcon className="size-3 shrink-0 text-emerald-500" />}
      </div>
      {descriptor.description && (
        <p className="mt-0.5 line-clamp-2 break-words text-[11px] leading-snug text-muted-foreground">
          {descriptor.description}
        </p>
      )}
    </div>
  )
}

function ToolboxActivityCard({
  descriptor,
  readOnly,
  isStateMachine,
  onAddActivity,
}: Readonly<{
  descriptor: ActivityDescriptor
  readOnly?: boolean
  isStateMachine?: boolean
  onAddActivity: (descriptor: ActivityDescriptor) => void
}>) {
  const visual = resolveCategoryVisual(descriptor.category, descriptor.kind)
  const title = descriptor.displayName || descriptor.name || descriptor.typeName || "Step"
  const interactive = !readOnly && !isStateMachine

  return (
    <button
      type="button"
      disabled={!interactive}
      draggable={interactive}
      onDragStart={(e) => {
        if (!descriptor.typeName || !interactive) return
        e.dataTransfer.setData(ELSA_ACTIVITY_DRAG_MIME, descriptor.typeName)
        e.dataTransfer.effectAllowed = "move"
      }}
      onClick={() => interactive && onAddActivity(descriptor)}
      className={cn(
        "group flex w-full items-start gap-2 rounded-xl border bg-card p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        interactive ? "cursor-pointer hover:border-primary/40 hover:shadow-xs" : "opacity-75",
        readOnly && "pointer-events-none opacity-60"
      )}
    >
      {!isStateMachine && (
        <GripVerticalIcon className="mt-0.5 hidden size-3.5 shrink-0 text-muted-foreground/50 md:block" />
      )}
      <ToolboxCardMeta descriptor={descriptor} title={title} visual={visual} />
      {!isStateMachine && (
        <PlusIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-70 group-hover:text-primary group-hover:opacity-100" />
      )}
    </button>
  )
}

function ToolboxDescriptorGroups({
  groups,
  isLoading,
  readOnly,
  isStateMachine,
  onAddActivity,
}: Readonly<{
  groups: Array<{ category: string; items: ActivityDescriptor[] }>
  isLoading?: boolean
  readOnly?: boolean
  isStateMachine: boolean
  onAddActivity: (descriptor: ActivityDescriptor) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (isLoading)
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {workflowT("workflows.text.loading_activity_descriptors", {
          defaultValue: "Loading activity descriptors...",
        })}
      </p>
    )
  if (groups.length === 0)
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {workflowT("workflows.text.no_matching_activities_found", {
          defaultValue: "No matching activities found.",
        })}
      </p>
    )

  return groups.map((group) => {
    const visual = resolveCategoryVisual(group.category)
    return (
      <div key={group.category} className="flex flex-col gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5 px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          <CategoryIcon
            iconKey={visual.iconKey}
            className={cn("size-3.5 shrink-0", visual.iconTextClass)}
          />
          <span className="min-w-0 truncate">{group.category}</span>
          <span className="ml-auto shrink-0 font-mono text-[10px]">{group.items.length}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {group.items.map((desc) => (
            <ToolboxActivityCard
              key={desc.typeName}
              descriptor={desc}
              readOnly={readOnly}
              isStateMachine={isStateMachine}
              onAddActivity={onAddActivity}
            />
          ))}
        </div>
      </div>
    )
  })
}

export function StudioToolboxPanel(props: Readonly<StudioToolboxPanelProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { activeKind = "flowchart", categorizedDescriptors, readOnly } = props
  const [search, setSearch] = React.useState("")
  const [kindFilter, setKindFilter] = React.useState<KindFilter>("all")
  const isStateMachine = activeKind === "statemachine"
  const query = search.trim().toLowerCase()

  const filteredGroups = React.useMemo(
    () =>
      categorizedDescriptors
        .map((group) => ({
          category: group.category,
          items: group.items.filter((item) => matchesFilter(item, query, kindFilter)),
        }))
        .filter((group) => group.items.length > 0),
    [categorizedDescriptors, kindFilter, query]
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex flex-col gap-2 border-b p-3">
        {isStateMachine && (
          <AddStateToolboxCard readOnly={readOnly} onAddState={props.onAddState} />
        )}
        {activeKind === "sequence" && props.insertAfterLabel && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-[11px]">
            <span className="truncate font-medium text-primary">
              {_resumeT("workflows.text.resume_21d99e0d96", { defaultValue: "Inserting after" })}{" "}
              {props.insertAfterLabel}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title={_resumeT("workflows.text.resume_60904a9b5c", {
                defaultValue: "Append to end instead",
              })}
              onClick={props.onClearInsertAfter}
            >
              <XIcon className="size-3" />
            </Button>
          </div>
        )}
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={_resumeT("workflows.text.resume_0d85c38cfc", {
              defaultValue: "Search Elsa activities...",
            })}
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
          <ToolboxDescriptorGroups
            groups={filteredGroups}
            isLoading={props.isLoading}
            readOnly={readOnly}
            isStateMachine={isStateMachine}
            onAddActivity={props.onAddActivity}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
