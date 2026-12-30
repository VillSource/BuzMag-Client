import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { SearchIcon, XIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  AddStateToolboxCard,
  ToolboxDescriptorGroups,
} from "@/components/workflows/studio/studio-toolbox-cards"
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
