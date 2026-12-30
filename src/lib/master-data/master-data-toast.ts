import i18n from "@/lib/i18n"

type ToastAction =
  | "created"
  | "updated"
  | "deleted"
  | "activated"
  | "deactivated"
  | "saved"
  | "removed"
  | "defaultUpdated"
  | "seeded"
  | "cloned"

const resources: Record<string, string> = {
  calendar: "calendar",
  holidayEntry: "holiday entry",
  holidayYear: "holiday year",
  conversion: "conversion",
  currency: "exchange rate",
  paymentMethod: "payment method",
  paymentTerm: "payment term",
  region: "region",
  sequenceRule: "sequence rule",
  sequenceCounter: "sequence counter",
  taxCode: "tax code",
  uom: "UoM",
  masterDataDefaults: "master data defaults",
}

function translate(key: string, defaultValue: string, options?: Record<string, unknown>) {
  return i18n.t(key, { ...options, defaultValue })
}

function resolveResourceLabel(resource: string) {
  return i18n.t(`masterToast.resources.${resource}`, {
    defaultValue: resources[resource] ?? resource,
  })
}

function capitalizeEnglish(value: string) {
  if (!value) return value
  const lang = i18n.resolvedLanguage ?? i18n.language ?? "en"
  if (!lang.startsWith("en")) return value
  return value[0].toUpperCase() + value.slice(1)
}

export function masterDataSuccess(action: ToastAction, resource: string) {
  const resourceLabel = resolveResourceLabel(resource)
  const defaults: Record<ToastAction, string> = {
    created: `${resourceLabel} created`,
    updated: `${resourceLabel} updated`,
    deleted: `${resourceLabel} deleted`,
    activated: `${resourceLabel} activated`,
    deactivated: `${resourceLabel} deactivated`,
    saved: `${resourceLabel} saved`,
    removed: `${resourceLabel} removed`,
    defaultUpdated: `Default ${resourceLabel} updated`,
    seeded: `${resourceLabel} seeded`,
    cloned: `${resourceLabel} cloned`,
  }
  const translated = translate(`masterToast.success.${action}`, defaults[action], {
    resource: resourceLabel,
  })
  return action === "defaultUpdated" ? translated : capitalizeEnglish(translated)
}

export function masterDataErrorTitle(action: string) {
  const defaults: Record<string, string> = {
    create: "Create failed",
    update: "Update failed",
    delete: "Delete failed",
    action: "Action failed",
    activate: "Activate failed",
    deactivate: "Deactivate failed",
    save: "Save failed",
    remove: "Remove failed",
    clone: "Clone failed",
    seed: "Seed failed",
    preview: "Preview failed",
    bulk: "Bulk upsert failed",
  }
  return translate(`masterToast.errorTitles.${action}`, defaults[action] ?? action)
}

export function masterDataFallback(action: string, resource: string) {
  const resourceLabel = resolveResourceLabel(resource)
  const defaults: Record<string, string> = {
    create: `Failed to create ${resourceLabel}.`,
    update: `Failed to update ${resourceLabel}.`,
    delete: `Failed to delete ${resourceLabel}.`,
    activate: `Failed to activate ${resourceLabel}.`,
    deactivate: `Failed to deactivate ${resourceLabel}.`,
    save: `Failed to save ${resourceLabel}.`,
    remove: `Failed to remove ${resourceLabel}.`,
    defaultUpdate: `Failed to set default ${resourceLabel}.`,
    seedCounter: "Failed to seed sequence counter.",
    clone: "Failed to clone year.",
    seed: "Failed to seed default master data.",
    preview: "Failed to preview sequence number.",
    bulk: "Failed to bulk upsert exchange rates.",
  }
  const fallback =
    defaults[action] ??
    translate("masterToast.fallback.unexpected", "An unexpected error occurred.")
  return translate(`masterToast.fallback.${action}`, fallback, {
    resource: resourceLabel,
  })
}

export function masterDataSeedSummary(summary: string) {
  return summary
}

export function masterDataProcessedExchangeRates(count: number | string) {
  const numericCount = Number(count)
  return translate(
    "masterToast.success.processedExchangeRates",
    `Processed ${numericCount} exchange rate(s)`,
    { count: Number.isFinite(numericCount) ? numericCount : count }
  )
}
