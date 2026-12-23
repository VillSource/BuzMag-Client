import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type {
  ElsaActivityJson,
  ElsaWrappedInput,
  SwitchCaseItem,
} from "@/lib/workflows/workflow-types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function toActivityPropertyKey(name: string): string {
  return name ? name.charAt(0).toLowerCase() + name.slice(1) : ""
}

export function findActivityPropertyKey(
  activity: ElsaActivityJson,
  inputName: string
): string {
  const camel = toActivityPropertyKey(inputName)
  if (camel in activity) return camel
  if (inputName in activity) return inputName
  const lower = inputName.toLowerCase()
  return Object.keys(activity).find((key) => key.toLowerCase() === lower) ?? camel
}

export function formatClrTypeShortName(rawType: unknown): string {
  if (typeof rawType === "string" && rawType.trim()) {
    const firstPart = rawType.split(",")[0]?.trim() ?? "Object"
    const segments = firstPart.split(".")
    return segments[segments.length - 1] || "Object"
  }
  if (isRecord(rawType) && typeof rawType.name === "string") {
    return rawType.name
  }
  return "Object"
}

export interface DecodedActivityInput {
  syntax: string
  value: unknown
  memoryReferenceId: string
  isWrapped: boolean
  typeName: string
}

function resolveWrappedSyntax(
  expr: Record<string, unknown> | undefined,
  memRef: Record<string, unknown> | undefined,
  defaultSyntax: string
): string {
  if (typeof expr?.type === "string" && expr.type) {
    return expr.type
  }
  if (typeof memRef?.id === "string" && memRef.id) {
    return "Variable"
  }
  return defaultSyntax
}

function readRecordVarId(rec: Record<string, unknown>): string {
  if (typeof rec.id === "string" && rec.id) return rec.id
  return typeof rec.name === "string" ? rec.name : ""
}

function extractVariableId(value: unknown, fallbackMemId: string): string {
  if (isRecord(value)) return readRecordVarId(value) || fallbackMemId
  if (typeof value !== "string" || !value.trim()) return fallbackMemId
  try {
    const parsed: unknown = JSON.parse(value)
    return isRecord(parsed)
      ? readRecordVarId(parsed) || fallbackMemId
      : fallbackMemId
  } catch {
    return value.trim()
  }
}

export function serializeElsaVariableRef(variable: {
  id?: string | null
  name?: string | null
  typeName?: string | null
}): Record<string, string> {
  const id = variable.id || variable.name || ""
  const name = variable.name || id
  return variable.typeName ? { id, name, typeName: variable.typeName } : { id, name }
}

function resolveEnvelopeMemoryId(
  syntax: string,
  expr: Record<string, unknown> | undefined,
  memRef: Record<string, unknown> | undefined
): string {
  const rawMemId = typeof memRef?.id === "string" ? memRef.id : ""
  return syntax === "Variable"
    ? extractVariableId(expr?.value, rawMemId)
    : rawMemId
}

function decodeWrappedEnvelope(
  raw: Record<string, unknown>,
  defaultValue: unknown,
  defaultSyntax: string,
  fallbackTypeName: string
): DecodedActivityInput | null {
  const expr = isRecord(raw.expression) ? raw.expression : undefined
  const memRef = isRecord(raw.memoryReference) ? raw.memoryReference : undefined
  if (!expr && !memRef) return null

  const syntax = resolveWrappedSyntax(expr, memRef, defaultSyntax)
  const typeName =
    typeof raw.typeName === "string" ? raw.typeName : fallbackTypeName

  return {
    syntax,
    value: expr?.value ?? defaultValue,
    memoryReferenceId: resolveEnvelopeMemoryId(syntax, expr, memRef),
    isWrapped: true,
    typeName,
  }
}

export function readActivityInputValue(
  activity: ElsaActivityJson,
  descriptor: InputDescriptor
): DecodedActivityInput {
  const key = findActivityPropertyKey(activity, descriptor.name ?? "")
  const raw = activity[key]
  const isWrapped = descriptor.isWrapped !== false
  const defaultSyntax = descriptor.defaultSyntax || "Literal"
  const fallbackVal = descriptor.defaultValue ?? ""
  const typeName = formatClrTypeShortName(descriptor.typeName)

  if (!isWrapped) {
    const val = raw !== undefined ? raw : fallbackVal
    return {
      syntax: defaultSyntax,
      value: val,
      memoryReferenceId: isRecord(val) ? extractVariableId(val, "") : "",
      isWrapped: false,
      typeName,
    }
  }

  if (isRecord(raw)) {
    const decoded = decodeWrappedEnvelope(
      raw,
      fallbackVal,
      defaultSyntax,
      typeName
    )
    if (decoded) {
      return decoded
    }
  }

  return {
    syntax: defaultSyntax,
    value: raw !== undefined ? raw : fallbackVal,
    memoryReferenceId: "",
    isWrapped: true,
    typeName,
  }
}

export interface ActivityInputPatch {
  syntax?: string
  value?: unknown
  memoryReferenceId?: string
}

function encodeWrappedValue(
  typeName: string,
  syntax: string,
  value: unknown
): ElsaWrappedInput {
  return {
    typeName,
    expression: {
      type: syntax,
      value: syntax === "Variable" && value === "" ? null : value,
    },
  }
}

function resolveNextValue(
  current: DecodedActivityInput,
  patch: ActivityInputPatch,
  nextSyntax: string
): unknown {
  if (patch.value !== undefined) return patch.value
  if (patch.syntax && patch.syntax !== current.syntax) {
    if (nextSyntax === "Variable") return null
    if (current.syntax === "Variable") return ""
  }
  return current.value
}

export function writeActivityInputValue(
  activity: ElsaActivityJson,
  descriptor: InputDescriptor,
  patch: ActivityInputPatch
): ElsaActivityJson {
  const inputName = descriptor.name ?? ""
  if (!inputName) {
    return activity
  }
  const key = findActivityPropertyKey(activity, inputName)
  const current = readActivityInputValue(activity, descriptor)
  const nextSyntax = patch.syntax ?? current.syntax
  const nextValue = resolveNextValue(current, patch, nextSyntax)

  const encoded = current.isWrapped
    ? encodeWrappedValue(current.typeName, nextSyntax, nextValue)
    : nextValue

  return {
    ...activity,
    [key]: encoded,
  }
}

export function readActivityOutputBinding(
  activity: ElsaActivityJson,
  outputName: string
): string {
  const raw = activity[findActivityPropertyKey(activity, outputName)]
  if (!isRecord(raw) || !isRecord(raw.memoryReference)) return ""
  return typeof raw.memoryReference.id === "string" ? raw.memoryReference.id : ""
}

export function writeActivityOutputBinding(
  activity: ElsaActivityJson,
  outputName: string,
  variableId: string | null,
  typeName = "Object"
): ElsaActivityJson {
  const key = findActivityPropertyKey(activity, outputName)
  if (!variableId) {
    const copy = { ...activity }
    delete copy[key]
    return copy
  }
  return { ...activity, [key]: { typeName, memoryReference: { id: variableId } } }
}

export function writeSwitchCases(
  activity: ElsaActivityJson,
  cases: SwitchCaseItem[]
): ElsaActivityJson {
  const key = findActivityPropertyKey(activity, "cases")
  return {
    ...activity,
    [key]: cases.map(({ label, condition }) => ({ label, condition })),
  }
}
