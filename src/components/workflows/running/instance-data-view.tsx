import * as React from "react"
import { cn } from "cn"
import { CheckIcon, CopyIcon, SearchIcon } from "lucide-react"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"

type DataSectionTab = "variables" | "input" | "output"

function isEmptyRecord(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return true
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === "object") return Object.keys(value as object).length === 0
  return false
}

function countPayloadEntries(payload: unknown): number {
  if (!payload || typeof payload !== "object") return 0
  return Array.isArray(payload) ? payload.length : Object.keys(payload).length
}

function formatCopyText(value: unknown): string {
  if (typeof value === "string") return value
  return JSON.stringify(value ?? null, null, 2)
}

function CopyValueButton({ value }: { value: unknown }) {
  const [copied, setCopied] = React.useState(false)
  const handleCopy = () => {
    void navigator.clipboard?.writeText(formatCopyText(value))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  return (
    <button
      type="button"
      title="Copy value"
      onClick={handleCopy}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {copied ? <CheckIcon className="size-3 text-emerald-500" /> : <CopyIcon className="size-3" />}
    </button>
  )
}

function ValueDisplay({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <span className="font-mono text-[11px] italic text-muted-foreground">null</span>
  }
  if (typeof value !== "object") {
    return (
      <span className="break-all font-mono text-[11px] text-foreground">
        {String(value)}
      </span>
    )
  }
  return (
    <pre className="mt-1 max-h-52 overflow-auto rounded-lg border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed text-foreground">
      {JSON.stringify(value, null, 2)}
    </pre>
  )
}

function VariablesTabBody({ variables }: { variables: ResolvedVariableModel[] }) {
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
            placeholder="Filter variables..."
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
          {hideEmpty ? "Populated" : "All"}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
          {variables.length === 0
            ? "No variables recorded on this workflow instance."
            : "No variables match your current filter."}
        </div>
      ) : (
        filtered.map((variable, idx) => (
          <div
            key={variable.id ?? variable.name ?? idx}
            className="flex flex-col gap-1 rounded-xl border bg-card p-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate font-semibold">
                {variable.name || variable.id || `Variable #${idx + 1}`}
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
}: {
  title: string
  emptyLabel: string
  payload: unknown
}) {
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

export function InstanceDataView({
  instance,
  variables,
}: {
  instance: WorkflowInstanceModel
  variables: ResolvedVariableModel[]
}) {
  const [section, setSection] = React.useState<DataSectionTab>("variables")
  const inputPayload = instance.workflowState?.input
  const outputPayload = instance.workflowState?.output
  const inputCount = countPayloadEntries(inputPayload)
  const outputCount = countPayloadEntries(outputPayload)

  const tabs: Array<{ id: DataSectionTab; label: string }> = [
    { id: "variables", label: `Variables (${variables.length})` },
    { id: "input", label: inputCount > 0 ? `Input (${inputCount})` : "Input" },
    { id: "output", label: outputCount > 0 ? `Output (${outputCount})` : "Output" },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="border-b px-3 py-2">
        <div className="grid grid-cols-3 rounded-lg bg-muted p-0.5 text-[11px]">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "truncate rounded-md px-2 py-1 font-medium transition-colors",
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
        {section === "input" && (
          <PayloadEntriesTabBody
            title="Workflow Input"
            emptyLabel="No workflow input was provided for this run."
            payload={inputPayload}
          />
        )}
        {section === "output" && (
          <PayloadEntriesTabBody
            title="Workflow Output"
            emptyLabel="No workflow output has been produced yet."
            payload={outputPayload}
          />
        )}
      </ScrollArea>
    </div>
  )
}
