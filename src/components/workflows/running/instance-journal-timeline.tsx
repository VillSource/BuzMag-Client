import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import {
  AlertTriangleIcon,
  BookmarkIcon,
  CheckCircle2Icon,
  PlayCircleIcon,
  SearchIcon,
} from "lucide-react"
import type { WorkflowExecutionLogRecord } from "@/api/generated/types/WorkflowExecutionLogRecord"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export interface InstanceJournalTimelineProps {
  records: WorkflowExecutionLogRecord[]
  selectedNodeId: string | null
  onSelectActivityNode: (activityId: string) => void
}

function EventDotIcon({ eventName }: Readonly<{ eventName?: string | null }>) {
  const lower = (eventName || "").toLowerCase()
  if (lower.includes("fault") || lower.includes("error")) {
    return <AlertTriangleIcon className="size-3.5 shrink-0 text-destructive" />
  }
  if (lower.includes("suspend") || lower.includes("bookmark")) {
    return <BookmarkIcon className="size-3.5 shrink-0 text-amber-500" />
  }
  if (lower.includes("complet") || lower.includes("finish")) {
    return <CheckCircle2Icon className="size-3.5 shrink-0 text-emerald-500" />
  }
  return <PlayCircleIcon className="size-3.5 shrink-0 text-sky-500" />
}

function resolveJournalEntryTitle(entry: WorkflowExecutionLogRecord): string {
  return entry.activityName || entry.activityId || entry.activityType || "Workflow"
}

function JournalEntryCard({
  entry,
  fallbackSeq,
  isSelected,
  onSelect,
}: Readonly<{
  entry: WorkflowExecutionLogRecord
  fallbackSeq: number
  isSelected: boolean
  onSelect: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-1 rounded-xl border p-2.5 text-left transition-colors",
        isSelected ? "border-primary bg-primary/8" : "bg-card hover:border-foreground/25"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <EventDotIcon eventName={entry.eventName} />
          <span className="truncate text-xs font-semibold">{resolveJournalEntryTitle(entry)}</span>
        </div>
        <span className="max-w-[120px] shrink-0 truncate rounded bg-muted px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
          {entry.eventName || workflowT("workflows.text.step")}
        </span>
      </div>

      {entry.message && (
        <p className="line-clamp-2 break-words font-mono text-[11px] text-destructive">
          {entry.message}
        </p>
      )}

      <div className="flex min-w-0 items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span className="min-w-0 truncate font-mono">
          #{entry.sequence ?? fallbackSeq} · {entry.activityType}
        </span>
        <span className="shrink-0">{formatRelativeTimestamp(entry.timestamp)}</span>
      </div>
    </button>
  )
}

export function InstanceJournalTimeline({
  records,
  selectedNodeId,
  onSelectActivityNode,
}: Readonly<InstanceJournalTimelineProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const [query, setQuery] = React.useState("")
  const normalized = query.trim().toLowerCase()

  const filtered = React.useMemo(() => {
    if (!normalized) return records
    return records.filter((rec) => {
      const text =
        `${rec.activityName ?? ""} ${rec.activityId ?? ""} ${rec.activityType ?? ""} ${rec.eventName ?? ""} ${rec.message ?? ""}`.toLowerCase()
      return text.includes(normalized)
    })
  }, [normalized, records])

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex flex-col gap-2 border-b p-3">
        <span className="text-xs font-semibold">
          {_resumeT("workflows.text.resume_9362d1f73c", { defaultValue: "Execution Journal (" })}
          {records.length})
        </span>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={workflowT("workflows.text.filter_step_events", {
              defaultValue: "Filter step events...",
            })}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-1.5 p-2.5">
          {filtered.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              {workflowT("workflows.text.no_journal_entries_recorded_for_this_run", {
                defaultValue: "No journal entries recorded for this run.",
              })}
            </p>
          )}
          {filtered.map((entry, idx) => {
            const actId = entry.activityId ?? ""
            return (
              <JournalEntryCard
                key={entry.id ?? `${entry.sequence ?? idx}`}
                entry={entry}
                fallbackSeq={idx + 1}
                isSelected={Boolean(actId && actId === selectedNodeId)}
                onSelect={() => {
                  if (actId) onSelectActivityNode(actId)
                }}
              />
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
