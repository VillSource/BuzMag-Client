import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Panel } from "@xyflow/react"
import { cn } from "cn"
import { ChevronDownIcon, ChevronUpIcon, GitBranchIcon, ListTreeIcon, MapIcon } from "lucide-react"
import type { WorkflowInspectViewMode } from "@/lib/workflows/workflow-types"

const VIEW_MODES: Array<{
  value: WorkflowInspectViewMode
  label: string
  shortLabel: string
  title: string
  Icon: typeof MapIcon
}> = [
  {
    value: "map",
    label: "Full Map",
    shortLabel: "Map",
    title: "View the complete workflow diagram with execution highlights",
    Icon: MapIcon,
  },
  {
    value: "path",
    label: "Path Taken",
    shortLabel: "Path",
    title: "Focus only on steps executed so far and active next options",
    Icon: GitBranchIcon,
  },
  {
    value: "journey",
    label: "Journey",
    shortLabel: "Journey",
    title: "View a simple step-by-step timeline of what happened",
    Icon: ListTreeIcon,
  },
]

export function InspectViewModeSwitcher({
  value,
  onChange,
  className,
}: Readonly<{
  value: WorkflowInspectViewMode
  onChange: (mode: WorkflowInspectViewMode) => void
  className?: string
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div
      role="tablist"
      aria-label={workflowT("workflows.text.execution_visualization_mode", {
        defaultValue: "Execution visualization mode",
      })}
      className={cn(
        "inline-flex items-center rounded-xl border bg-card/95 p-0.5 shadow-xs backdrop-blur-xs",
        className
      )}
    >
      {VIEW_MODES.map(({ value: modeValue, label, shortLabel, title, Icon }) => {
        const active = value === modeValue
        return (
          <button
            key={modeValue}
            type="button"
            role="tab"
            aria-selected={active}
            title={workflowT(`workflows.text.view_${modeValue}_title`, { defaultValue: title })}
            onClick={() => onChange(modeValue)}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-3 shrink-0" />
            <span className="hidden xl:inline">
              {workflowT(`workflows.text.view_${modeValue}`, { defaultValue: label })}
            </span>
            <span className="xl:hidden">
              {workflowT(`workflows.text.view_${modeValue}_short`, { defaultValue: shortLabel })}
            </span>
          </button>
        )
      })}
    </div>
  )
}

const LEGEND_ITEMS = [
  { label: "Done", dotClass: "bg-emerald-500" },
  { label: "Waiting", dotClass: "bg-sky-500 animate-pulse" },
  { label: "Running", dotClass: "bg-sky-500" },
  { label: "Failed", dotClass: "bg-destructive" },
  {
    label: "Not reached",
    dotClass: "border border-dashed border-muted-foreground/60 bg-transparent",
  },
] as const

export function InspectStatusLegend() {
  const { t: workflowT } = useWorkflowTranslation()
  const [collapsed, setCollapsed] = React.useState(false)

  return (
    <div className="flex items-center gap-2 rounded-xl border bg-card/95 px-2.5 py-1.5 text-[11px] shadow-xs backdrop-blur-xs">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
      >
        <span>{workflowT("workflows.text.key", { defaultValue: "Key" })}</span>
        {collapsed ? <ChevronUpIcon className="size-3" /> : <ChevronDownIcon className="size-3" />}
      </button>

      {!collapsed && (
        <div className="flex flex-wrap items-center gap-2.5 border-l pl-2.5">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1 text-muted-foreground">
              <span className={cn("size-2 rounded-full", item.dotClass)} />
              <span>
                {workflowT(`workflows.text.legend_${item.label}`, { defaultValue: item.label })}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function WorkflowInspectCanvasOverlays({
  viewMode,
  onChangeViewMode,
}: Readonly<{
  viewMode: WorkflowInspectViewMode
  onChangeViewMode: (mode: WorkflowInspectViewMode) => void
}>) {
  return (
    <>
      <Panel position="top-left">
        <InspectViewModeSwitcher value={viewMode} onChange={onChangeViewMode} />
      </Panel>
      <Panel position="bottom-right" className="hidden sm:block">
        <InspectStatusLegend />
      </Panel>
    </>
  )
}
