import type { TFunction } from "i18next"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { SearchIcon } from "lucide-react"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CopyValueButton,
  ValueDisplay,
} from "@/components/workflows/running/instance-data-primitives"
import { InstancePropertiesTab } from "@/components/workflows/running/instance-properties-tab"
import {
  countPayloadEntries,
  formatCopyText,
  isEmptyRecord,
} from "@/lib/workflows/elsa-instance-data-helpers"

type DataSectionTab = "variables" | "properties" | "input" | "output"

function VariablesTabBody({ variables }: Readonly<{ variables: ResolvedVariableModel[] }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [query, setQuery] = React.useState("")
  const [hideEmpty, setHideEmpty] = React.useState(false)
  const normalized = query.trim().toLowerCase()

  const filtered = React.useMemo(
    () =>
      variables.filter((v) => {
        if (hideEmpty && isEmptyRecord(v.value)) return false
        if (!normalized) return true
        const text = `${v.name ?? ""} ${v.id ?? ""} ${formatCopyText(v.value)}`.toLowerCase()
        return text.includes(normalized)
      }),
    [hideEmpty, normalized, variables]
  )

  return (
    <div className="flex flex-col gap-2.5 p-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={workflowT("workflows.text.filter_variables", {
              defaultValue: "Filter variables...",
            })}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => setHideEmpty((v) => !v)}
          className={cn(
            "shrink-0 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors",
            hideEmpty
              ? "border-primary/40 bg-primary/10 text-primary"
              : "bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          {workflowT(hideEmpty ? "workflows.text.populated" : "workflows.text.all")}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
          {variables.length === 0
            ? workflowT("workflows.text.no_variables_recorded")
            : workflowT("workflows.text.no_variables_match")}
        </div>
      ) : (
        filtered.map((variable, idx) => (
          <div
            key={variable.id ?? variable.name ?? idx}
            className="flex flex-col gap-1 rounded-xl border bg-card p-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate font-semibold">
                {variable.name ||
                  variable.id ||
                  workflowT("workflowsUi.running.data.variableFallback", { index: idx + 1 })}
              </span>
              <CopyValueButton value={variable.value} />
            </div>
            <ValueDisplay value={variable.value} />
          </div>
        ))
      )}
    </div>
  )
}

function PayloadEntriesTabBody({
  title,
  emptyLabel,
  payload,
}: Readonly<{
  title: string
  emptyLabel: string
  payload: unknown
}>) {
  if (isEmptyRecord(payload)) {
    return (
      <div className="p-3.5">
        <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      </div>
    )
  }

  const isPlainObj = typeof payload === "object" && !Array.isArray(payload) && payload !== null
  const entries = isPlainObj ? Object.entries(payload as Record<string, unknown>) : []

  return (
    <div className="flex flex-col gap-2.5 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground">
          {title} ({isPlainObj ? entries.length : 1})
        </span>
        <CopyValueButton value={payload} />
      </div>

      {isPlainObj ? (
        entries.map(([key, val]) => (
          <div key={key} className="flex flex-col gap-1 rounded-xl border bg-card p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate font-semibold">{key}</span>
              <CopyValueButton value={val} />
            </div>
            <ValueDisplay value={val} />
          </div>
        ))
      ) : (
        <div className="rounded-xl border bg-card p-2.5">
          <ValueDisplay value={payload} />
        </div>
      )}
    </div>
  )
}

function formatCountTabLabel(base: string, count: number): string {
  return count > 0 ? `${base} (${count})` : base
}

function buildDataTabs(
  counts: { variables: number; properties: number; input: number; output: number },
  t: TFunction
): Array<{ id: DataSectionTab; label: string; title: string }> {
  return [
    {
      id: "variables",
      label: t("workflowsUi.running.data.tabs.varsCount", { count: counts.variables }),
      title: t("workflowsUi.running.data.tabs.varsTitle", { count: counts.variables }),
    },
    {
      id: "properties",
      label: formatCountTabLabel(t("workflowsUi.running.data.tabs.props"), counts.properties),
      title: t("workflowsUi.running.data.tabs.propsTitle", { count: counts.properties }),
    },
    {
      id: "input",
      label: formatCountTabLabel(t("workflowsUi.running.data.tabs.input"), counts.input),
      title: t("workflowsUi.running.data.tabs.inputTitle", { count: counts.input }),
    },
    {
      id: "output",
      label: formatCountTabLabel(t("workflowsUi.running.data.tabs.output"), counts.output),
      title: t("workflowsUi.running.data.tabs.outputTitle", { count: counts.output }),
    },
  ]
}

export function InstanceDataView({
  instance,
  variables,
}: Readonly<{
  instance: WorkflowInstanceModel
  variables: ResolvedVariableModel[]
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [section, setSection] = React.useState<DataSectionTab>("variables")
  const inputPayload = instance.workflowState?.input
  const outputPayload = instance.workflowState?.output
  const tabs = buildDataTabs(
    {
      variables: variables.length,
      properties: countPayloadEntries(instance.workflowState?.properties),
      input: countPayloadEntries(inputPayload),
      output: countPayloadEntries(outputPayload),
    },
    workflowT
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="border-b px-3 py-2">
        <div className="grid grid-cols-4 rounded-lg bg-muted p-0.5 text-[11px]">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.title}
              onClick={() => setSection(item.id)}
              className={cn(
                "truncate rounded-md px-1.5 py-1 font-medium transition-colors",
                section === item.id
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        {section === "variables" && <VariablesTabBody variables={variables} />}
        {section === "properties" && <InstancePropertiesTab instance={instance} />}
        {section === "input" && (
          <PayloadEntriesTabBody
            title={workflowT("workflows.text.workflow_input", { defaultValue: "Workflow Input" })}
            emptyLabel={workflowT("workflowsUi.running.data.emptyInput")}
            payload={inputPayload}
          />
        )}
        {section === "output" && (
          <PayloadEntriesTabBody
            title={workflowT("workflows.text.workflow_output", { defaultValue: "Workflow Output" })}
            emptyLabel={workflowT("workflowsUi.running.data.emptyOutput")}
            payload={outputPayload}
          />
        )}
      </ScrollArea>
    </div>
  )
}
