import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { extractForkBranches } from "@/lib/workflows/elsa-multi-kind"
import type {
  CategoryVisualMeta,
  ElsaActivityJson,
  ElsaExpressionBlock,
  ResolvedActivityPort,
  SwitchCaseItem,
} from "@/lib/workflows/workflow-types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

const CATEGORY_STYLES: Array<{
  match: RegExp
  meta: Omit<CategoryVisualMeta, "categoryLabel">
}> = [
  {
    match: /http|webhook|endpoint|api/i,
    meta: {
      iconKey: "globe",
      headerBgClass: "bg-sky-500/10 dark:bg-sky-500/15",
      iconTextClass: "text-sky-600 dark:text-sky-400",
      badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    },
  },
  {
    match: /branch|control|flow|decision|switch/i,
    meta: {
      iconKey: "git-branch",
      headerBgClass: "bg-amber-500/10 dark:bg-amber-500/15",
      iconTextClass: "text-amber-600 dark:text-amber-400",
      badgeClass:
        "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    },
  },
  {
    match: /loop|foreach|while/i,
    meta: {
      iconKey: "repeat",
      headerBgClass: "bg-violet-500/10 dark:bg-violet-500/15",
      iconTextClass: "text-violet-600 dark:text-violet-400",
      badgeClass:
        "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    },
  },
  {
    match: /timer|cron|schedule|delay/i,
    meta: {
      iconKey: "clock",
      headerBgClass: "bg-teal-500/10 dark:bg-teal-500/15",
      iconTextClass: "text-teal-600 dark:text-teal-400",
      badgeClass:
        "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300",
    },
  },
  {
    match: /console|primitive|log/i,
    meta: {
      iconKey: "terminal",
      headerBgClass: "bg-slate-500/10 dark:bg-slate-500/15",
      iconTextClass: "text-slate-600 dark:text-slate-300",
      badgeClass:
        "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    },
  },
  {
    match: /mail|email|notification/i,
    meta: {
      iconKey: "mail",
      headerBgClass: "bg-rose-500/10 dark:bg-rose-500/15",
      iconTextClass: "text-rose-600 dark:text-rose-400",
      badgeClass:
        "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    },
  },
  {
    match: /script|javascript|csharp|liquid|code/i,
    meta: {
      iconKey: "code",
      headerBgClass: "bg-indigo-500/10 dark:bg-indigo-500/15",
      iconTextClass: "text-indigo-600 dark:text-indigo-400",
      badgeClass:
        "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    },
  },
  {
    match: /variable|data|storage|sql/i,
    meta: {
      iconKey: "database",
      headerBgClass: "bg-emerald-500/10 dark:bg-emerald-500/15",
      iconTextClass: "text-emerald-600 dark:text-emerald-400",
      badgeClass:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    },
  },
]

export function resolveCategoryVisual(
  category?: string | null,
  kind?: string | null
): CategoryVisualMeta {
  const categoryLabel = (category || kind || "Activity").trim()
  for (const entry of CATEGORY_STYLES) {
    if (entry.match.test(categoryLabel)) {
      return { categoryLabel, ...entry.meta }
    }
  }
  if (kind === "Trigger") {
    return {
      categoryLabel,
      iconKey: "zap",
      headerBgClass: "bg-emerald-500/10 dark:bg-emerald-500/15",
      iconTextClass: "text-emerald-600 dark:text-emerald-400",
      badgeClass:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    }
  }
  return {
    categoryLabel,
    iconKey: "box",
    headerBgClass: "bg-primary/5 dark:bg-primary/10",
    iconTextClass: "text-primary",
    badgeClass: "border-border bg-muted text-foreground",
  }
}

function unwrapCasesArray(rawCases: unknown): unknown[] {
  if (Array.isArray(rawCases)) {
    return rawCases
  }
  if (
    isRecord(rawCases) &&
    isRecord(rawCases.expression) &&
    Array.isArray(rawCases.expression.value)
  ) {
    return rawCases.expression.value
  }
  return []
}

export function extractSwitchCases(activity: ElsaActivityJson): SwitchCaseItem[] {
  const list = unwrapCasesArray(activity.cases ?? activity.Cases)

  return list
    .filter(isRecord)
    .map((item, idx) => {
      const rawLabel = item.label ?? item.Label
      const label = (
        typeof rawLabel === "string" || typeof rawLabel === "number"
          ? String(rawLabel)
          : `Case ${idx + 1}`
      ).trim()
      const rawCond = item.condition ?? item.Condition
      const condition: ElsaExpressionBlock = isRecord(rawCond)
        ? {
            type:
              typeof rawCond.type === "string" ? rawCond.type : "JavaScript",
            value: rawCond.value ?? "true",
          }
        : { type: "JavaScript", value: "true" }
      return { label, condition }
    })
    .filter((item) => item.label !== "")
}

function resolvePortTone(portName: string): ResolvedActivityPort["tone"] {
  const lower = portName.toLowerCase()
  if (lower === "true" || lower === "matched" || lower === "approved") {
    return "success"
  }
  if (lower === "false" || lower === "error" || lower === "faulted" || lower === "rejected") {
    return "danger"
  }
  if (lower === "default" || lower === "timeout") {
    return "warning"
  }
  return "default"
}

function extractCustomOutcomes(activity: ElsaActivityJson): string[] {
  const raw = activity.outcomes ?? activity.expectedStatuses
  if (Array.isArray(raw)) {
    return raw.map(String).filter(Boolean)
  }
  if (
    isRecord(raw) &&
    isRecord(raw.expression) &&
    Array.isArray(raw.expression.value)
  ) {
    return raw.expression.value.map(String).filter(Boolean)
  }
  return []
}

function appendDescriptorPorts(
  portsMap: Map<string, ResolvedActivityPort>,
  descriptor?: ActivityDescriptor
) {
  for (const port of descriptor?.ports ?? []) {
    if (port.type === "Embedded" || port.isBrowsable === false || !port.name) {
      continue
    }
    portsMap.set(port.name, {
      name: port.name,
      displayName: port.displayName || port.name,
      tone: resolvePortTone(port.name),
    })
  }
}

function appendDynamicPorts(
  portsMap: Map<string, ResolvedActivityPort>,
  activity: ElsaActivityJson
) {
  for (const switchCase of extractSwitchCases(activity)) {
    portsMap.set(switchCase.label, { name: switchCase.label, displayName: switchCase.label, tone: resolvePortTone(switchCase.label) })
  }
  if (/Fork/i.test(activity.type)) {
    for (const branch of extractForkBranches(activity)) {
      portsMap.set(branch, { name: branch, displayName: branch, tone: "default" })
    }
  }
  if (/Switch/i.test(activity.type) && !portsMap.has("Default")) {
    portsMap.set("Default", { name: "Default", displayName: "Default", tone: "warning" })
  }
  for (const outcome of extractCustomOutcomes(activity)) {
    if (!portsMap.has(outcome)) {
      portsMap.set(outcome, { name: outcome, displayName: outcome, tone: resolvePortTone(outcome) })
    }
  }
}

export function resolveActivityPorts(
  activity: ElsaActivityJson,
  descriptor?: ActivityDescriptor
): { hasTargetPort: boolean; outputPorts: ResolvedActivityPort[] } {
  const isStartTrigger =
    descriptor?.kind === "Trigger" && descriptor.isStart === true
  if (descriptor?.isTerminal) {
    return { hasTargetPort: true, outputPorts: [] }
  }

  const portsMap = new Map<string, ResolvedActivityPort>()
  appendDescriptorPorts(portsMap, descriptor)
  appendDynamicPorts(portsMap, activity)

  if (portsMap.size === 0) {
    portsMap.set("Done", {
      name: "Done",
      displayName: "Done",
      tone: "default",
    })
  }

  return {
    hasTargetPort: !isStartTrigger,
    outputPorts: [...portsMap.values()],
  }
}
