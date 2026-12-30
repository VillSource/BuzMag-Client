import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import i18n from "@/lib/i18n"

export type UiHintKind =
  | "checkbox"
  | "check-list"
  | "radio-list"
  | "drop-down"
  | "multi-text"
  | "multi-line"
  | "single-line"
  | "password"
  | "code-editor"
  | "json-editor"
  | "dictionary"
  | "variable-picker"
  | "type-picker"
  | "output-picker"
  | "outcome-picker"
  | "dynamic-outcomes"
  | "workflow-definition-picker"
  | "http-status-codes"
  | "cron-expression"
  | "color-picker"
  | "date-picker"
  | "datetime-picker"
  | "number"
  | "timespan"

const HINT_ALIAS_MAP: Record<string, UiHintKind> = {
  checkbox: "checkbox",
  switch: "checkbox",
  toggle: "checkbox",
  checklist: "check-list",
  radiolist: "radio-list",
  dropdown: "drop-down",
  select: "drop-down",
  multitext: "multi-text",
  tags: "multi-text",
  multiline: "multi-line",
  textarea: "multi-line",
  singleline: "single-line",
  text: "single-line",
  password: "password",
  secret: "password",
  codeeditor: "code-editor",
  code: "code-editor",
  jsoneditor: "json-editor",
  json: "json-editor",
  dictionary: "dictionary",
  keyvalue: "dictionary",
  variablepicker: "variable-picker",
  typepicker: "type-picker",
  outputpicker: "output-picker",
  outcomepicker: "outcome-picker",
  dynamicoutcomes: "dynamic-outcomes",
  workflowdefinitionpicker: "workflow-definition-picker",
  httpstatuscodes: "http-status-codes",
  cronexpression: "cron-expression",
  cron: "cron-expression",
  colorpicker: "color-picker",
  color: "color-picker",
  datepicker: "date-picker",
  date: "date-picker",
  datetimepicker: "datetime-picker",
  datetime: "datetime-picker",
  number: "number",
  numeric: "number",
  timespan: "timespan",
  duration: "timespan",
}

const SERVER_OPTION_KINDS = new Set<UiHintKind>([
  "drop-down",
  "radio-list",
  "check-list",
  "outcome-picker",
  "dynamic-outcomes",
  "http-status-codes",
])

const NUMERIC_TYPE_RE = /^(Int16|Int32|Int64|UInt16|UInt32|UInt64|Double|Single|Decimal|Number)$/i
const DATETIME_TYPE_RE = /^(DateTime|DateTimeOffset)$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function compactHintKey(raw: string): string {
  return raw.toLowerCase().replaceAll(/[\s_-]+/g, "")
}

function inferKindFromClrType(typeName: string): UiHintKind | null {
  if (typeName === "Boolean") return "checkbox"
  if (NUMERIC_TYPE_RE.test(typeName)) return "number"
  if (DATETIME_TYPE_RE.test(typeName)) return "datetime-picker"
  if (typeName === "DateOnly") return "date-picker"
  if (typeName === "TimeSpan") return "timespan"
  return null
}

export function resolveUiHintKind(
  descriptor: Pick<InputDescriptor, "uiHint" | "isSensitive">,
  typeName: string
): UiHintKind {
  if (descriptor.isSensitive) return "password"

  const rawHint = descriptor.uiHint?.trim() ?? ""
  const mapped = rawHint ? HINT_ALIAS_MAP[compactHintKey(rawHint)] : undefined

  if (mapped && mapped !== "single-line") {
    return mapped
  }

  return inferKindFromClrType(typeName) ?? "single-line"
}

const STRUCTURED_DATA_KINDS = new Set<UiHintKind>([
  "checkbox",
  "check-list",
  "radio-list",
  "drop-down",
  "multi-text",
  "code-editor",
  "json-editor",
  "dictionary",
  "outcome-picker",
  "dynamic-outcomes",
  "http-status-codes",
  "workflow-definition-picker",
  "color-picker",
  "date-picker",
  "datetime-picker",
  "timespan",
  "cron-expression",
])

const UI_HINT_LABEL_KEYS: Record<UiHintKind, string> = {
  checkbox: "workflowsUi.studio.uiHints.checkbox",
  "check-list": "workflowsUi.studio.uiHints.checkList",
  "radio-list": "workflowsUi.studio.uiHints.radioList",
  "drop-down": "workflowsUi.studio.uiHints.dropDown",
  "multi-text": "workflowsUi.studio.uiHints.multiText",
  "multi-line": "workflowsUi.studio.uiHints.multiLine",
  "single-line": "workflowsUi.studio.uiHints.singleLine",
  password: "workflowsUi.studio.uiHints.password",
  "code-editor": "workflowsUi.studio.uiHints.codeEditor",
  "json-editor": "workflowsUi.studio.uiHints.jsonEditor",
  dictionary: "workflowsUi.studio.uiHints.dictionary",
  "variable-picker": "workflowsUi.studio.uiHints.variablePicker",
  "type-picker": "workflowsUi.studio.uiHints.typePicker",
  "output-picker": "workflowsUi.studio.uiHints.outputPicker",
  "outcome-picker": "workflowsUi.studio.uiHints.outcomes",
  "dynamic-outcomes": "workflowsUi.studio.uiHints.outcomes",
  "workflow-definition-picker": "workflowsUi.studio.uiHints.workflowPicker",
  "http-status-codes": "workflowsUi.studio.uiHints.httpStatusCodes",
  "cron-expression": "workflowsUi.studio.uiHints.cronExpression",
  "color-picker": "workflowsUi.studio.uiHints.colorPicker",
  "date-picker": "workflowsUi.studio.uiHints.datePicker",
  "datetime-picker": "workflowsUi.studio.uiHints.dateTimePicker",
  number: "workflowsUi.studio.uiHints.number",
  timespan: "workflowsUi.studio.uiHints.timespan",
}

export function getUiHintLabel(kind: UiHintKind): string {
  return i18n.t(UI_HINT_LABEL_KEYS[kind] ?? "workflowsUi.studio.uiHints.literal")
}

export function shouldFetchServerOptions(kind: UiHintKind): boolean {
  return SERVER_OPTION_KINDS.has(kind)
}

export function shouldUseUiHintControl(
  syntax: string,
  isWrapped: boolean,
  kind: UiHintKind
): boolean {
  const normalized = syntax.toLowerCase()
  if (!isWrapped || normalized === "literal") return true
  if (normalized === "object" || normalized === "json") {
    return STRUCTURED_DATA_KINDS.has(kind)
  }
  return false
}

export interface UiSpecMeta {
  placeholder?: string
  codeLanguage?: string
  min?: number
  max?: number
  step?: number
  rows?: number
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

export function extractUiSpecMeta(descriptor: InputDescriptor): UiSpecMeta {
  const specs = descriptor.uiSpecifications
  if (!isRecord(specs)) return {}
  const props = isRecord(specs.props) ? specs.props : specs
  const codeSpecs = isRecord(specs["code-editor"]) ? specs["code-editor"] : props

  return {
    placeholder: toOptionalString(props.placeholder),
    codeLanguage: toOptionalString(codeSpecs.language),
    min: toOptionalNumber(props.min),
    max: toOptionalNumber(props.max),
    step: toOptionalNumber(props.step),
    rows: toOptionalNumber(props.rows),
  }
}
