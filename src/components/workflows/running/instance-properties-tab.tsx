import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "lucide-react"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Input } from "@/components/ui/input"
import {
  CopyValueButton,
  ValueDisplay,
} from "@/components/workflows/running/instance-data-primitives"
import {
  buildInstanceMetadataRows,
  buildPropertySnapshot,
  computePropertySnapshotDiff,
  extractPropertyEntries,
  formatCopyText,
  isEmptyRecord,
  type PropertyChangeKind,
} from "@/lib/workflows/elsa-instance-data-helpers"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

interface PropertyTrackerState {
  instanceId: string | undefined
  signature: string
  snapshot: Map<string, string>
  changes: Map<string, PropertyChangeKind>
}

function useTrackedPropertyChanges(
  instanceId: string | undefined,
  entries: Array<[string, unknown]>
): Map<string, PropertyChangeKind> {
  const signature = React.useMemo(
    () => entries.map(([key, val]) => `${key}:${formatCopyText(val)}`).join("\u0000"),
    [entries]
  )

  const [tracker, setTracker] = React.useState<PropertyTrackerState>(() => ({
    instanceId,
    signature,
    snapshot: buildPropertySnapshot(entries),
    changes: new Map(),
  }))

  if (tracker.instanceId !== instanceId) {
    setTracker({
      instanceId,
      signature,
      snapshot: buildPropertySnapshot(entries),
      changes: new Map(),
    })
  } else if (tracker.signature !== signature) {
    const nextSnapshot = buildPropertySnapshot(entries)
    const diff = computePropertySnapshotDiff(tracker.snapshot, nextSnapshot)
    setTracker({
      instanceId,
      signature,
      snapshot: nextSnapshot,
      changes: diff.size > 0 ? diff : tracker.changes,
    })
  }

  return tracker.changes
}

function PropertyEntryCard({
  propKey,
  value,
  changeKind,
}: Readonly<{
  propKey: string
  value: unknown
  changeKind?: PropertyChangeKind
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-card p-2.5 text-xs transition-colors",
        changeKind === "new" && "border-emerald-500/45 bg-emerald-500/5",
        changeKind === "updated" && "border-amber-500/45 bg-amber-500/5"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate font-semibold">{propKey}</span>
          {changeKind && (
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
                changeKind === "new"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              )}
            >
              {workflowT(changeKind === "new" ? "workflows.text.new" : "workflows.text.updated")}
            </span>
          )}
        </div>
        <CopyValueButton value={value} />
      </div>
      <ValueDisplay value={value} />
    </div>
  )
}

function InstanceRuntimeMetadataCard({
  instance,
}: Readonly<{
  instance: WorkflowInstanceModel
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [open, setOpen] = React.useState(false)
  const rows = buildInstanceMetadataRows(instance)

  return (
    <div className="rounded-xl border bg-muted/15">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <span>
          {workflowT("workflows.text.instance_runtime_metadata", {
            defaultValue: "Instance Runtime Metadata",
          })}
        </span>
        {open ? <ChevronUpIcon className="size-3.5" /> : <ChevronDownIcon className="size-3.5" />}
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-2.5 border-t p-3 text-[11px]">
          {rows.map((row) => (
            <div key={row.label} className="min-w-0">
              <div className="text-[10px] text-muted-foreground">{row.label}</div>
              <div
                className={cn(
                  "mt-0.5 truncate font-medium text-foreground",
                  row.mono && "font-mono"
                )}
                title={row.value}
              >
                {row.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function InstancePropertiesTab({
  instance,
}: Readonly<{
  instance: WorkflowInstanceModel
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [query, setQuery] = React.useState("")
  const [hideEmpty, setHideEmpty] = React.useState(false)
  const propertiesPayload = instance.workflowState?.properties
  const entries = React.useMemo(
    () => extractPropertyEntries(propertiesPayload),
    [propertiesPayload]
  )
  const changes = useTrackedPropertyChanges(instance.id, entries)
  const normalized = query.trim().toLowerCase()

  const filtered = React.useMemo(
    () =>
      entries.filter(([key, val]) => {
        if (hideEmpty && isEmptyRecord(val)) return false
        if (!normalized) return true
        return `${key} ${formatCopyText(val)}`.toLowerCase().includes(normalized)
      }),
    [entries, hideEmpty, normalized]
  )

  const isRunning = instance.status === "Running"

  return (
    <div className="flex flex-col gap-2.5 p-3">
      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1.5">
          {isRunning && (
            <span className="inline-block size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-500" />
          )}
          <span className="truncate">
            {workflowT(isRunning ? "workflows.text.live_monitoring" : "workflows.text.snapshot")} ·{" "}
            {formatRelativeTimestamp(instance.updatedAt)}
          </span>
        </div>
        {entries.length > 0 && (
          <CopyValueButton
            value={propertiesPayload}
            title={workflowT("workflows.text.copy_all_workflow_properties_json", {
              defaultValue: "Copy all workflow properties JSON",
            })}
          />
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={workflowT("workflows.text.filter_properties", {
              defaultValue: "Filter properties...",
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
          {entries.length === 0
            ? workflowT("workflows.text.no_properties_recorded")
            : workflowT("workflows.text.no_properties_match")}
        </div>
      ) : (
        filtered.map(([key, val]) => (
          <PropertyEntryCard key={key} propKey={key} value={val} changeKind={changes.get(key)} />
        ))
      )}

      <InstanceRuntimeMetadataCard instance={instance} />
    </div>
  )
}
