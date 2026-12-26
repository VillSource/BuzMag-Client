import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { formatClrTypeShortName } from "@/lib/workflows/elsa-expression-codec"

export function escapeJsStringLiteral(value: string): string {
  return value.replaceAll("\\", String.raw`\\`).replaceAll("'", String.raw`\'`)
}

export function buildGetInputExpression(inputName: string): string {
  return `getInput('${escapeJsStringLiteral(inputName)}')`
}

export function parseGetInputExpression(expr: string): string | null {
  const match = /^getInput\(\s*(['"])(.*?)\1\s*\)$/.exec(expr.trim())
  if (!match) return null
  return match[2].replaceAll(String.raw`\'`, "'").replaceAll(String.raw`\\`, "\\")
}

const TS_TYPE_MAP: Record<string, string> = {
  string: "string",
  guid: "string",
  char: "string",
  boolean: "boolean",
  bool: "boolean",
  int16: "number",
  int32: "number",
  int64: "number",
  int: "number",
  long: "number",
  short: "number",
  byte: "number",
  double: "number",
  single: "number",
  float: "number",
  decimal: "number",
  number: "number",
  datetime: "Date | string",
  datetimeoffset: "Date | string",
  timespan: "string",
  object: "any",
  dynamic: "any",
  expandoobject: "Record<string, any>",
}

function mapToTsType(rawType: unknown): string {
  const short = formatClrTypeShortName(rawType)
  const isArray = short.endsWith("[]")
  const base = (isArray ? short.slice(0, -2) : short).toLowerCase()
  const mapped = TS_TYPE_MAP[base] ?? "any"
  return isArray ? `${mapped}[]` : mapped
}

function toSafeJsProp(name: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
    ? name
    : `'${escapeJsStringLiteral(name)}'`
}

function buildUnionType(names: string[]): string {
  const unique = Array.from(new Set(names.filter(Boolean)))
  if (unique.length === 0) return "string"
  return unique.map((n) => `'${escapeJsStringLiteral(n)}'`).join(" | ")
}

function buildPropLines(
  entries: Array<{ name: string; tsType: string; comment?: string }>
): string[] {
  return entries.map(({ name, tsType, comment }) => {
    const doc = comment ? `  /** ${comment.replaceAll("*/", "* /")} */\n` : ""
    return `${doc}  ${toSafeJsProp(name)}: ${tsType};`
  })
}

export interface LocalElsaTypingsInput {
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
}

export function buildLocalElsaTypings(input: LocalElsaTypingsInput): string {
  const varEntries = input.variables
    .filter((v) => Boolean(v.name?.trim()))
    .map((v) => ({
      name: v.name!.trim(),
      tsType: mapToTsType(v.typeName),
      comment: `Variable (${formatClrTypeShortName(v.typeName)})`,
    }))

  const inEntries = input.workflowInputs
    .filter((i) => Boolean(i.name?.trim()))
    .map((i) => ({
      name: i.name!.trim(),
      tsType: mapToTsType(i.type),
      comment: i.description || `Workflow input (${formatClrTypeShortName(i.type)})`,
    }))

  const outEntries = input.workflowOutputs
    .filter((o) => Boolean(o.name?.trim()))
    .map((o) => ({
      name: o.name!.trim(),
      tsType: mapToTsType(o.type),
      comment: o.description || `Workflow output (${formatClrTypeShortName(o.type)})`,
    }))

  const varUnion = buildUnionType(varEntries.map((e) => e.name))
  const inUnion = buildUnionType(inEntries.map((e) => e.name))
  const outUnion = buildUnionType(outEntries.map((e) => e.name))

  const varOverloads = varEntries.map(
    (e) =>
      `declare function getVariable(name: '${escapeJsStringLiteral(e.name)}'): ${e.tsType};`
  )
  const inOverloads = inEntries.map(
    (e) =>
      `declare function getInput(name: '${escapeJsStringLiteral(e.name)}'): ${e.tsType};`
  )

  return [
    "// Live declarations generated from current Workflow Studio state",
    "declare const variables: {",
    ...buildPropLines(varEntries),
    "  [key: string]: any;",
    "};",
    "declare const input: {",
    ...buildPropLines(inEntries),
    "  [key: string]: any;",
    "};",
    "declare const outputs: {",
    ...buildPropLines(outEntries),
    "  [key: string]: any;",
    "};",
    ...varOverloads,
    `declare function getVariable(name: ${varUnion} | (string & {})): any;`,
    `declare function setVariable(name: ${varUnion} | (string & {}), value: any): void;`,
    ...inOverloads,
    `declare function getInput(name: ${inUnion} | (string & {})): any;`,
    `declare function setOutput(name: ${outUnion} | (string & {}), value: any): void;`,
    "declare function getCorrelationId(): string | undefined;",
    "declare function getWorkflowInstanceId(): string;",
    "declare function getWorkflowDefinitionId(): string;",
    "declare function getLastResult(): any;",
  ].join("\n")
}
