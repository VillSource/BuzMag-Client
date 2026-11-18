import type {
  ElsaBoundOutput,
  ElsaExpression,
  ElsaFlowchartActivity,
  ElsaWrappedInput,
  ExpressionDescriptorModel,
  InputDefinition,
  InputDescriptor,
  OutputDefinition,
  OutputDescriptor,
  StorageDriverDescriptor,
  VariableDefinition,
  VariableTypeDescriptor,
  WorkflowExecuteResult,
} from '@/modules/workflows/types/elsa.types';
import {
  ELSA_PERSISTABLE_INPUT_DRIVERS,
  ELSA_STORAGE_DRIVER_ALIASES,
  ELSA_STORAGE_DRIVER_ASSEMBLY_NAMES,
  readCaseField,
  readEnvelopeField,
  readTypeString,
  toCamelCase,
  toPascalCase,
  toRecordOrNull,
} from './elsa-schema';

/* ------------------------------------------------------------------ *
 * Elsa 3.9 Variable Type, Storage Driver & UIHint Registries
 * ------------------------------------------------------------------ */

export const DEFAULT_ELSA_TYPE_DESCRIPTORS: VariableTypeDescriptor[] = [
  { typeName: 'String', displayName: 'String', category: 'Primitives', description: 'UTF-16 text string' },
  { typeName: 'Int32', displayName: 'Int32', category: 'Primitives', description: '32-bit signed integer' },
  { typeName: 'Int64', displayName: 'Int64', category: 'Primitives', description: '64-bit signed integer' },
  { typeName: 'Decimal', displayName: 'Decimal', category: 'Primitives', description: 'High-precision decimal number' },
  { typeName: 'Double', displayName: 'Double', category: 'Primitives', description: 'Double-precision floating point' },
  { typeName: 'Boolean', displayName: 'Boolean', category: 'Primitives', description: 'True / False value' },
  { typeName: 'DateTime', displayName: 'DateTime', category: 'Primitives', description: 'Date and time value' },
  { typeName: 'TimeSpan', displayName: 'TimeSpan', category: 'Primitives', description: 'Elapsed time interval' },
  { typeName: 'Guid', displayName: 'Guid', category: 'Primitives', description: 'Globally unique identifier' },
  { typeName: 'Object', displayName: 'Object', category: 'Dynamic', description: 'Arbitrary JSON object or value' },
  { typeName: 'Json', displayName: 'JSON', category: 'Dynamic', description: 'Structured JSON payload' },
];

export const DEFAULT_ELSA_STORAGE_DRIVERS: StorageDriverDescriptor[] = [
  {
    typeName: ELSA_STORAGE_DRIVER_ASSEMBLY_NAMES.workflowInstance,
    displayName: 'Workflow Instance',
    priority: 100,
    deprecated: false,
  },
  {
    typeName: ELSA_STORAGE_DRIVER_ASSEMBLY_NAMES.memory,
    displayName: 'Memory (Ephemeral)',
    priority: 50,
    deprecated: false,
  },
];

export const ELSA_INPUT_UI_HINTS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Auto (Infer from Type)' },
  { value: 'singleline', label: 'Single Line' },
  { value: 'multiline', label: 'Multi Line' },
  { value: 'checkbox', label: 'Checkbox / Switch' },
  { value: 'json-editor', label: 'JSON Editor' },
  { value: 'code-editor', label: 'Code Editor' },
  { value: 'datetime-picker', label: 'Date / Time Picker' },
  { value: 'dropdown', label: 'Dropdown' },
];

export function mergeVariableTypeDescriptors(
  serverTypes: VariableTypeDescriptor[],
): VariableTypeDescriptor[] {
  const seen = new Set<string>();
  const merged: VariableTypeDescriptor[] = [];
  for (const item of [...serverTypes, ...DEFAULT_ELSA_TYPE_DESCRIPTORS]) {
    if (!item.typeName || seen.has(item.typeName)) continue;
    seen.add(item.typeName);
    merged.push(item);
  }
  return merged;
}

export function mergeStorageDriverDescriptors(
  serverDrivers: StorageDriverDescriptor[],
): StorageDriverDescriptor[] {
  const seen = new Set<string>();
  const merged: StorageDriverDescriptor[] = [];
  for (const item of [...serverDrivers, ...DEFAULT_ELSA_STORAGE_DRIVERS]) {
    if (!item.typeName || seen.has(item.typeName)) continue;
    seen.add(item.typeName);
    merged.push(item);
  }
  return merged;
}

export function resolveTypeLabel(typeVal: unknown): string {
  if (typeof typeVal === 'string' && typeVal.trim()) return typeVal.trim();
  if (typeVal && typeof typeVal === 'object') {
    const rec = typeVal as { typeName?: unknown; name?: unknown; displayName?: unknown };
    const candidate = rec.displayName ?? rec.typeName ?? rec.name;
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return 'String';
}

/* ------------------------------------------------------------------ *
 * Storage Driver Alias & Persistence Helpers
 * Grounded in Elsa 3.9 WorkflowStateExtractor.GetPersistableInput
 * ------------------------------------------------------------------ */

function readStorageDriverTypeString(rawType: unknown): string {
  if (typeof rawType === 'string') return rawType.trim();
  if (rawType && typeof rawType === 'object') {
    const rec = rawType as { typeName?: unknown; name?: unknown };
    const candidate = rec.typeName ?? rec.name;
    if (typeof candidate === 'string') return candidate.trim();
  }
  return '';
}

function extractStorageDriverShortName(rawType: unknown): string {
  const full = readStorageDriverTypeString(rawType);
  if (!full) return '';
  const typeOnly = full.split(',')[0]?.trim() ?? '';
  return (typeOnly.split('.').pop() ?? '').trim();
}

/** Resolves a persisted `storageDriverType` (short alias or assembly-qualified name) to a descriptor `typeName`. */
export function resolveMatchingStorageDriverTypeName(
  rawType: unknown,
  drivers: StorageDriverDescriptor[],
  fallback = '',
): string {
  const raw = readStorageDriverTypeString(rawType);
  if (!raw) return fallback;
  const exact = drivers.find((d) => d.typeName === raw);
  if (exact) return exact.typeName;
  const short = extractStorageDriverShortName(raw).toLowerCase();
  if (short) {
    const byShort = drivers.find(
      (d) => extractStorageDriverShortName(d.typeName).toLowerCase() === short,
    );
    if (byShort) return byShort.typeName;
  }
  return raw;
}

/** Resolves a human-readable Storage Driver label matching both Elsa aliases and assembly-qualified names. */
export function formatStorageDriverDisplayName(
  rawType: unknown,
  drivers: StorageDriverDescriptor[],
): string | null {
  const raw = readStorageDriverTypeString(rawType);
  if (!raw) return null;
  const matchedName = resolveMatchingStorageDriverTypeName(raw, drivers, raw);
  return (
    drivers.find((d) => d.typeName === matchedName)?.displayName ??
    extractStorageDriverShortName(raw) ??
    raw
  );
}

/**
 * Matches Elsa 3.9 `WorkflowStateExtractor.GetPersistableInput`:
 * only `WorkflowInstanceStorageDriver` and legacy `WorkflowStorageDriver` persist inputs into `workflowState.input`.
 */
export function isPersistableInputStorageDriver(rawType: unknown): boolean {
  const short = extractStorageDriverShortName(rawType).toLowerCase();
  return ELSA_PERSISTABLE_INPUT_DRIVERS.has(short);
}

/** Maps storage driver descriptor/short names onto Elsa `TypeJsonConverter` wire aliases when possible. */
export function toElsaStorageDriverWireValue(rawType: unknown): string | undefined {
  const raw = readStorageDriverTypeString(rawType);
  if (!raw) return undefined;
  const short = extractStorageDriverShortName(raw).toLowerCase();
  if (short === 'workflowinstancestoragedriver') return ELSA_STORAGE_DRIVER_ALIASES.workflowInstance;
  if (short === 'workflowstoragedriver') return ELSA_STORAGE_DRIVER_ALIASES.legacyWorkflow;
  if (short === 'memorystoragedriver') return ELSA_STORAGE_DRIVER_ALIASES.memory;
  return raw;
}

/* ------------------------------------------------------------------ *
 * Definition InputDefinition[] / OutputDefinition[] Serialization
 * ------------------------------------------------------------------ */

/** Normalizes workflow `InputDefinition[]` from camelCase or PascalCase JSON payloads. */
export function normalizeInputDefinitions(rawInputs: unknown): InputDefinition[] {
  if (!Array.isArray(rawInputs)) return [];
  const result: InputDefinition[] = [];
  for (const item of rawInputs) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = String(readCaseField<unknown>(rec, 'name') ?? '').trim();
    if (!name) continue;
    const displayNameRaw = readCaseField<unknown>(rec, 'displayName');
    const descRaw = readCaseField<unknown>(rec, 'description');
    const catRaw = readCaseField<unknown>(rec, 'category');
    const uiHintRaw = readCaseField<unknown>(rec, 'uiHint') ?? rec['UIHint'];
    const storageRaw =
      readCaseField<unknown>(rec, 'storageDriverType') ??
      readCaseField<unknown>(rec, 'storageDriverTypeName');
    const typeRaw = readCaseField<unknown>(rec, 'type') ?? readCaseField<unknown>(rec, 'typeName');
    const storageStr = readTypeString(storageRaw, '');

    result.push({
      name,
      displayName: typeof displayNameRaw === 'string' && displayNameRaw.trim() ? displayNameRaw.trim() : name,
      description: typeof descRaw === 'string' ? descRaw : undefined,
      category: typeof catRaw === 'string' && catRaw.trim() ? catRaw.trim() : undefined,
      type: readTypeString(typeRaw, 'String'),
      uiHint: typeof uiHintRaw === 'string' && uiHintRaw.trim() ? uiHintRaw.trim() : undefined,
      storageDriverType: storageStr || undefined,
    });
  }
  return result;
}

/** Normalizes workflow `OutputDefinition[]` from camelCase or PascalCase JSON payloads. */
export function normalizeOutputDefinitions(rawOutputs: unknown): OutputDefinition[] {
  if (!Array.isArray(rawOutputs)) return [];
  const result: OutputDefinition[] = [];
  for (const item of rawOutputs) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = String(readCaseField<unknown>(rec, 'name') ?? '').trim();
    if (!name) continue;
    const displayNameRaw = readCaseField<unknown>(rec, 'displayName');
    const descRaw = readCaseField<unknown>(rec, 'description');
    const catRaw = readCaseField<unknown>(rec, 'category');
    const typeRaw = readCaseField<unknown>(rec, 'type') ?? readCaseField<unknown>(rec, 'typeName');

    result.push({
      name,
      displayName: typeof displayNameRaw === 'string' && displayNameRaw.trim() ? displayNameRaw.trim() : name,
      description: typeof descRaw === 'string' ? descRaw : undefined,
      category: typeof catRaw === 'string' && catRaw.trim() ? catRaw.trim() : undefined,
      type: readTypeString(typeRaw, 'String'),
    });
  }
  return result;
}

/** Serializes a Studio `InputDefinition` into canonical Elsa 3.9 JSON (`TypeJsonConverter` safe). */
export function serializeInputDefinition(
  def: InputDefinition,
  options?: { preferAliasStorageDriver?: boolean },
): Record<string, unknown> {
  const name = (def.name ?? '').trim();
  const typeStr = readTypeString(def.type, 'String');
  const storageStr = options?.preferAliasStorageDriver
    ? toElsaStorageDriverWireValue(def.storageDriverType)
    : readStorageDriverTypeString(def.storageDriverType) || undefined;

  return {
    name,
    displayName: (def.displayName ?? '').trim() || name,
    description: def.description ?? '',
    category: def.category ?? '',
    type: typeStr,
    ...(def.uiHint?.trim() ? { uiHint: def.uiHint.trim() } : {}),
    ...(storageStr ? { storageDriverType: storageStr } : {}),
  };
}

/** Serializes a Studio `OutputDefinition` into canonical Elsa 3.9 JSON (`TypeJsonConverter` safe). */
export function serializeOutputDefinition(def: OutputDefinition): Record<string, unknown> {
  const name = (def.name ?? '').trim();
  return {
    name,
    displayName: (def.displayName ?? '').trim() || name,
    description: def.description ?? '',
    category: def.category ?? '',
    type: readTypeString(def.type, 'String'),
  };
}

/* ------------------------------------------------------------------ *
 * Activity Property & Expression Input/Output Converters
 * ------------------------------------------------------------------ */

/** Reads an activity property regardless of camelCase vs PascalCase serialization. */
export function getActivityProp(activity: ElsaFlowchartActivity, propName: string): unknown {
  return readCaseField(activity, propName);
}

/** Writes an activity property preserving existing key casing or defaulting to camelCase. */
export function setActivityProp(
  activity: ElsaFlowchartActivity,
  propName: string,
  value: unknown,
): ElsaFlowchartActivity {
  const camel = toCamelCase(propName);
  const pascal = toPascalCase(propName);
  const targetKey =
    pascal in activity && !(camel in activity) ? pascal : camel in activity ? camel : camel;

  const next: ElsaFlowchartActivity = { ...activity };
  if (targetKey !== pascal && pascal in next) delete next[pascal];
  if (targetKey !== camel && camel in next) delete next[camel];
  next[targetKey] = value;
  return next;
}

export function isWrappedInputValue(raw: unknown): raw is ElsaWrappedInput {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    'expression' in raw &&
    typeof (raw as ElsaWrappedInput).expression === 'object'
  );
}

export function isVariableObject(
  raw: unknown,
): raw is Partial<VariableDefinition> & { name?: string; id?: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false;
  const rec = raw as Record<string, unknown>;
  return ('id' in rec || 'name' in rec) && ('storageDriverTypeName' in rec || 'typeName' in rec);
}

export function buildVariableExpressionValue(variable: VariableDefinition): Record<string, unknown> {
  return {
    id: variable.id,
    name: variable.name,
    typeName: variable.typeName,
    ...(variable.isArray ? { isArray: true } : {}),
    value: variable.value ?? null,
    storageDriverTypeName: variable.storageDriverTypeName ?? ELSA_STORAGE_DRIVER_ALIASES.workflowInstance,
  };
}

export function isInputDefinitionObject(
  raw: unknown,
): raw is InputDefinition & Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false;
  const name = readCaseField<unknown>(raw as Record<string, unknown>, 'name');
  return typeof name === 'string' && name.trim().length > 0;
}

export function resolveInputExpressionName(rawVal: unknown): string {
  if (typeof rawVal === 'string') return rawVal.trim();
  if (isInputDefinitionObject(rawVal)) {
    return String(readCaseField<unknown>(rawVal, 'name') ?? '').trim();
  }
  return '';
}

/**
 * Elsa 3.9 `InputExpressionHandler` / `DefaultExpressionDescriptorProvider` deserializes
 * `expression.value` into `InputDefinition` JSON rather than accepting a bare input name string.
 */
export function buildInputExpressionValue(
  inputOrName: InputDefinition | string,
  inputs: InputDefinition[] = [],
): Record<string, unknown> {
  const rawName =
    typeof inputOrName === 'string' ? inputOrName.trim() : (inputOrName.name ?? '').trim();
  const matched =
    typeof inputOrName === 'string'
      ? inputs.find((item) => (item.name ?? '').trim() === rawName)
      : inputOrName;
  const name = (matched?.name ?? rawName).trim();
  const typeStr = readTypeString(matched?.type, 'Object');
  const storageStr = matched?.storageDriverType
    ? readTypeString(matched.storageDriverType, '')
    : '';

  return {
    name,
    displayName: (matched?.displayName ?? '').trim() || name,
    description: matched?.description ?? '',
    category: matched?.category ?? '',
    type: typeStr,
    ...(matched?.uiHint ? { uiHint: matched.uiHint } : {}),
    ...(storageStr ? { storageDriverType: storageStr } : {}),
  };
}

export function resolveVariableRef(
  rawVal: unknown,
  memoryRefId: string | undefined,
  variables: VariableDefinition[],
): {
  id: string;
  name: string;
  variable?: VariableDefinition;
  rawObject?: Record<string, unknown>;
} | null {
  if (memoryRefId) {
    const byMem = variables.find((v) => v.id === memoryRefId);
    if (byMem) return { id: byMem.id, name: byMem.name, variable: byMem };
  }

  if (typeof rawVal === 'object' && rawVal !== null && !Array.isArray(rawVal)) {
    const rec = rawVal as Record<string, unknown>;
    const objId = typeof rec.id === 'string' ? rec.id : '';
    const objName = typeof rec.name === 'string' ? rec.name : '';
    const matched =
      (objId ? variables.find((v) => v.id === objId) : undefined) ??
      (objName ? variables.find((v) => v.name === objName) : undefined);
    if (matched) {
      return { id: matched.id, name: matched.name, variable: matched, rawObject: rec };
    }
    if (objId || objName) {
      return { id: objId || objName, name: objName || objId, rawObject: rec };
    }
  }

  if (typeof rawVal === 'string' && rawVal.trim()) {
    const trimmed = rawVal.trim();
    const matched = variables.find((v) => v.id === trimmed || v.name === trimmed);
    if (matched) {
      return { id: matched.id, name: matched.name, variable: matched };
    }
    return { id: trimmed, name: trimmed };
  }

  if (memoryRefId) {
    return { id: memoryRefId, name: memoryRefId };
  }

  return null;
}

export function readWrappedInput(
  activity: ElsaFlowchartActivity,
  input: InputDescriptor,
): ElsaWrappedInput {
  const propName = input.name ?? '';
  const raw = getActivityProp(activity, propName);
  const typeName =
    typeof input.typeName === 'string' && input.typeName.length > 0 ? input.typeName : 'Object';

  if (isWrappedInputValue(raw)) {
    return {
      typeName: raw.typeName || typeName,
      expression: {
        type: raw.expression?.type || input.defaultSyntax || 'Literal',
        value: raw.expression?.value ?? '',
      },
      ...(raw.memoryReference ? { memoryReference: raw.memoryReference } : {}),
    };
  }

  return {
    typeName,
    expression: {
      type: input.defaultSyntax || 'Literal',
      value: raw !== undefined ? raw : (input.defaultValue ?? ''),
    },
  };
}

export function buildWrappedInput(
  typeName: string,
  expression: ElsaExpression,
  memoryReference?: { id: string } | null,
): ElsaWrappedInput {
  return {
    typeName: typeName || 'Object',
    expression: {
      type: expression.type || 'Literal',
      value: expression.value,
    },
    ...(memoryReference?.id ? { memoryReference } : {}),
  };
}

export function readBoundOutput(
  activity: ElsaFlowchartActivity,
  output: OutputDescriptor,
): ElsaBoundOutput | null {
  const raw = getActivityProp(activity, output.name ?? '');
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'memoryReference' in raw &&
    typeof (raw as ElsaBoundOutput).memoryReference?.id === 'string'
  ) {
    return raw as ElsaBoundOutput;
  }
  return null;
}

export function buildBoundOutput(typeName: string, variableId: string): ElsaBoundOutput {
  return {
    typeName: typeName || 'Object',
    memoryReference: { id: variableId },
  };
}

export function normalizeConditionExpression(raw: unknown): ElsaExpression | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const nested = readCaseField<unknown>(rec, 'expression');
    if (typeof nested === 'object' && nested !== null) {
      const expr = nested as Record<string, unknown>;
      return {
        type: String(readCaseField<unknown>(expr, 'type') ?? readCaseField<unknown>(expr, 'syntax') ?? 'Literal'),
        value: readCaseField<unknown>(expr, 'value') ?? '',
      };
    }
    if (
      'type' in rec ||
      'Type' in rec ||
      'syntax' in rec ||
      'Syntax' in rec ||
      'value' in rec ||
      'Value' in rec
    ) {
      return {
        type: String(readCaseField<unknown>(rec, 'type') ?? readCaseField<unknown>(rec, 'syntax') ?? 'Literal'),
        value: readCaseField<unknown>(rec, 'value') ?? readCaseField<unknown>(rec, 'expression') ?? '',
      };
    }
  }
  return {
    type: 'Literal',
    value:
      typeof raw === 'string' || typeof raw === 'boolean' || typeof raw === 'number'
        ? raw
        : String(raw),
  };
}

export function syncExpressionInputRef(
  expr: ElsaExpression | null | undefined,
  inputs: InputDefinition[],
): ElsaExpression | null | undefined {
  if (!expr || expr.type !== 'Input') return expr;
  const name = resolveInputExpressionName(expr.value);
  if (!name) return { type: 'Input', value: null };
  return {
    type: 'Input',
    value: buildInputExpressionValue(name, inputs),
  };
}

export function syncExpressionVariableRef(
  expr: ElsaExpression | null | undefined,
  variables: VariableDefinition[],
  memoryReferenceId?: string,
): ElsaExpression | null | undefined {
  if (!expr || expr.type !== 'Variable') return expr;
  const resolved = resolveVariableRef(expr.value, memoryReferenceId, variables);
  if (!resolved?.variable) return expr;
  return {
    type: 'Variable',
    value: buildVariableExpressionValue(resolved.variable),
  };
}

/* ------------------------------------------------------------------ *
 * Run Dialog UI Form <-> Elsa API Runtime Input Payload Converters
 * ------------------------------------------------------------------ */

export type InputFormControlKind =
  | 'boolean'
  | 'integer'
  | 'decimal'
  | 'datetime'
  | 'json'
  | 'textarea'
  | 'text';

export function inferInputControlKind(def: InputDefinition): InputFormControlKind {
  const hint = (def.uiHint ?? '').toLowerCase();
  const typeStr = resolveTypeLabel(def.type).toLowerCase();

  if (hint === 'checkbox') return 'boolean';
  if (hint === 'json-editor' || hint === 'code-editor' || hint === 'dictionary') return 'json';
  if (hint === 'datetime-picker') return 'datetime';
  if (hint === 'multiline' || hint === 'multitext') return 'textarea';
  if (hint === 'singleline') {
    if (typeStr.includes('int')) return 'integer';
    if (
      typeStr.includes('decimal') ||
      typeStr.includes('double') ||
      typeStr.includes('float') ||
      typeStr.includes('single') ||
      typeStr.includes('number')
    ) {
      return 'decimal';
    }
    return 'text';
  }

  if (typeStr === 'bool' || typeStr === 'boolean' || typeStr === 'system.boolean') {
    return 'boolean';
  }
  if (
    typeStr === 'int32' ||
    typeStr === 'int64' ||
    typeStr === 'int16' ||
    typeStr === 'byte' ||
    typeStr === 'system.int32' ||
    typeStr === 'system.int64'
  ) {
    return 'integer';
  }
  if (
    typeStr === 'decimal' ||
    typeStr === 'double' ||
    typeStr === 'single' ||
    typeStr === 'float' ||
    typeStr === 'number' ||
    typeStr === 'system.decimal' ||
    typeStr === 'system.double'
  ) {
    return 'decimal';
  }
  if (typeStr.includes('datetime')) return 'datetime';
  if (
    typeStr === 'object' ||
    typeStr === 'json' ||
    typeStr === 'expandoobject' ||
    typeStr.includes('dictionary') ||
    typeStr.includes('map') ||
    typeStr.startsWith('json') ||
    typeStr.endsWith('[]')
  ) {
    return 'json';
  }
  return 'text';
}

export type AdhocInputValueKind = 'string' | 'number' | 'boolean' | 'json';

export interface AdhocInputEntry {
  id: string;
  key: string;
  kind: AdhocInputValueKind;
  value: string;
}

export interface BuildFormPayloadResult {
  payload: Record<string, unknown> | undefined;
  fieldErrors: Record<string, string>;
}

/** Validates and converts UI Form inputs into an Elsa `ExpandoObject` dictionary payload. */
export function buildInputPayloadFromForm(
  declaredInputs: InputDefinition[],
  formValues: Record<string, string>,
  touchedBooleans: ReadonlySet<string>,
  customEntries: AdhocInputEntry[],
): BuildFormPayloadResult {
  const payload: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};

  for (const def of declaredInputs) {
    const key = (def.name ?? '').trim();
    if (!key) continue;
    const controlKind = inferInputControlKind(def);
    const raw = formValues[key];

    if (controlKind === 'boolean') {
      if (touchedBooleans.has(key) || raw === 'true' || raw === 'false') {
        payload[key] = raw === 'true';
      }
      continue;
    }

    const trimmed = (raw ?? '').trim();
    if (!trimmed) continue;

    if (controlKind === 'integer') {
      if (!/^-?\d+$/.test(trimmed)) {
        fieldErrors[key] = 'Must be a valid integer.';
        continue;
      }
      const parsed = Number(trimmed);
      if (!Number.isSafeInteger(parsed)) {
        fieldErrors[key] = 'Integer out of safe range.';
        continue;
      }
      payload[key] = parsed;
      continue;
    }

    if (controlKind === 'decimal') {
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) {
        fieldErrors[key] = 'Must be a valid number.';
        continue;
      }
      payload[key] = parsed;
      continue;
    }

    if (controlKind === 'json') {
      try {
        payload[key] = JSON.parse(trimmed) as unknown;
      } catch {
        fieldErrors[key] = 'Invalid JSON syntax.';
      }
      continue;
    }

    payload[key] = raw ?? '';
  }

  for (const entry of customEntries) {
    const key = entry.key.trim();
    if (!key) continue;

    if (entry.kind === 'boolean') {
      payload[key] = entry.value === 'true';
      continue;
    }

    const trimmed = entry.value.trim();
    if (entry.kind === 'number') {
      if (!trimmed) continue;
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) {
        fieldErrors[`custom:${entry.id}`] = `Custom field "${key}" must be a valid number.`;
        continue;
      }
      payload[key] = parsed;
      continue;
    }

    if (entry.kind === 'json') {
      if (!trimmed) continue;
      try {
        payload[key] = JSON.parse(trimmed) as unknown;
      } catch {
        fieldErrors[`custom:${entry.id}`] = `Custom field "${key}" has invalid JSON syntax.`;
      }
      continue;
    }

    payload[key] = entry.value;
  }

  return {
    payload: Object.keys(payload).length > 0 ? payload : undefined,
    fieldErrors,
  };
}

function inferAdhocKind(value: unknown): AdhocInputValueKind {
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (value !== null && typeof value === 'object') return 'json';
  return 'string';
}

function formatValueForControl(value: unknown, kind: InputFormControlKind): string {
  if (value === undefined || value === null) return '';
  if (kind === 'boolean') return value === true || value === 'true' ? 'true' : 'false';
  if (kind === 'json') {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/** Parses raw JSON payload text into structured Run Dialog UI Form state. */
export function parseJsonToFormState(
  jsonText: string,
  declaredInputs: InputDefinition[],
):
  | {
      ok: true;
      formValues: Record<string, string>;
      touchedBooleans: Set<string>;
      customEntries: AdhocInputEntry[];
    }
  | { ok: false; error: string } {
  const trimmed = jsonText.trim();
  let parsedObj: Record<string, unknown> = {};

  if (trimmed && trimmed !== '{}') {
    try {
      const rawParsed: unknown = JSON.parse(trimmed);
      if (typeof rawParsed !== 'object' || rawParsed === null || Array.isArray(rawParsed)) {
        return { ok: false, error: 'Input must be a JSON object.' };
      }
      parsedObj = rawParsed as Record<string, unknown>;
    } catch {
      return { ok: false, error: 'Invalid JSON syntax in Input payload.' };
    }
  }

  const declaredByName = new Map<string, InputDefinition>();
  for (const def of declaredInputs) {
    if (def.name?.trim()) declaredByName.set(def.name.trim(), def);
  }

  const formValues: Record<string, string> = {};
  const touchedBooleans = new Set<string>();
  const customEntries: AdhocInputEntry[] = [];

  Object.entries(parsedObj).forEach(([key, val], idx) => {
    const def = declaredByName.get(key);
    if (def) {
      const controlKind = inferInputControlKind(def);
      formValues[key] = formatValueForControl(val, controlKind);
      if (controlKind === 'boolean') {
        touchedBooleans.add(key);
      }
    } else {
      const kind = inferAdhocKind(val);
      customEntries.push({
        id: `adhoc_${idx}_${key}`,
        key,
        kind,
        value:
          kind === 'json'
            ? JSON.stringify(val, null, 2)
            : val === undefined || val === null
              ? ''
              : String(val),
      });
    }
  });

  return { ok: true, formValues, touchedBooleans, customEntries };
}

/** Ensures runtime Execute/Dispatch/Bookmark input is a valid Elsa dictionary (`ExpandoObject`). */
export function buildRuntimeInputDictionary(
  raw: Record<string, unknown> | undefined | null,
): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const entries = Object.entries(raw).filter(([, val]) => val !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/* ------------------------------------------------------------------ *
 * Runtime WorkflowOutput Converters
 * ------------------------------------------------------------------ */

export interface ExtractedWorkflowExecutionIO {
  workflowInstanceId?: string;
  status?: WorkflowExecuteResult['status'];
  subStatus?: WorkflowExecuteResult['subStatus'];
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  incidents: NonNullable<WorkflowExecuteResult['incidents']>;
  bookmarks: NonNullable<WorkflowExecuteResult['bookmarks']>;
}

/** Unwraps `{ workflowState }` or flat Execute/Instance payloads into normalized runtime Input/Output dictionaries. */
export function extractWorkflowOutputs(raw: unknown): ExtractedWorkflowExecutionIO {
  const rec = toRecordOrNull(raw) ?? {};
  const stateRec = toRecordOrNull(readEnvelopeField<unknown>(rec, 'workflowState', 'WorkflowState'));

  const workflowInstanceId =
    readEnvelopeField<string>(stateRec ?? undefined, 'id', 'Id') ??
    readEnvelopeField<string>(rec, 'workflowInstanceId', 'WorkflowInstanceId');
  const status =
    readEnvelopeField<WorkflowExecuteResult['status']>(stateRec ?? undefined, 'status', 'Status') ??
    readEnvelopeField<WorkflowExecuteResult['status']>(rec, 'status', 'Status');
  const subStatus =
    readEnvelopeField<WorkflowExecuteResult['subStatus']>(stateRec ?? undefined, 'subStatus', 'SubStatus') ??
    readEnvelopeField<WorkflowExecuteResult['subStatus']>(rec, 'subStatus', 'SubStatus');
  const incidents =
    readEnvelopeField<WorkflowExecuteResult['incidents']>(stateRec ?? undefined, 'incidents', 'Incidents') ??
    readEnvelopeField<WorkflowExecuteResult['incidents']>(rec, 'incidents', 'Incidents') ??
    [];
  const bookmarks =
    readEnvelopeField<WorkflowExecuteResult['bookmarks']>(stateRec ?? undefined, 'bookmarks', 'Bookmarks') ??
    readEnvelopeField<WorkflowExecuteResult['bookmarks']>(rec, 'bookmarks', 'Bookmarks') ??
    [];
  const input =
    toRecordOrNull(readEnvelopeField<unknown>(stateRec ?? undefined, 'input', 'Input')) ??
    toRecordOrNull(readEnvelopeField<unknown>(rec, 'input', 'Input'));
  const output =
    toRecordOrNull(readEnvelopeField<unknown>(stateRec ?? undefined, 'output', 'Output')) ??
    toRecordOrNull(readEnvelopeField<unknown>(rec, 'output', 'Output'));

  return {
    workflowInstanceId,
    status,
    subStatus,
    input,
    output,
    incidents,
    bookmarks,
  };
}

/** Builds display rows pairing declared Workflow Outputs with runtime values returned by Execute/Instance. */
export function buildOutputResultEntries(
  declaredOutputs: OutputDefinition[],
  rawOutput: Record<string, unknown> | null | undefined,
): Array<{
  name: string;
  displayName: string;
  type: string;
  declared: boolean;
  hasValue: boolean;
  value: unknown;
}> {
  const outMap = rawOutput ?? {};
  const entries: Array<{
    name: string;
    displayName: string;
    type: string;
    declared: boolean;
    hasValue: boolean;
    value: unknown;
  }> = [];
  const seen = new Set<string>();

  for (const def of declaredOutputs) {
    const name = (def.name ?? '').trim();
    if (!name) continue;
    seen.add(name);
    const hasValue = Object.prototype.hasOwnProperty.call(outMap, name);
    entries.push({
      name,
      displayName: def.displayName?.trim() || name,
      type: resolveTypeLabel(def.type),
      declared: true,
      hasValue,
      value: hasValue ? outMap[name] : undefined,
    });
  }

  for (const [k, v] of Object.entries(outMap)) {
    if (seen.has(k)) continue;
    entries.push({
      name: k,
      displayName: k,
      type: typeof v,
      declared: false,
      hasValue: true,
      value: v,
    });
  }

  return entries;
}

/** Ensures Workflow Input (`Input`) expression syntax is always selectable even if omitted by server descriptors. */
export function mergeSerializableSyntaxes(
  expressionDescriptors: ExpressionDescriptorModel[],
): ExpressionDescriptorModel[] {
  const list = expressionDescriptors.filter((e) => e.isSerializable !== false);
  const base: ExpressionDescriptorModel[] =
    list.length > 0
      ? [...list]
      : [
          { type: 'Literal', displayName: 'Literal', isSerializable: true, isBrowsable: false, properties: {} },
          { type: 'Variable', displayName: 'Variable', isSerializable: true, isBrowsable: true, properties: {} },
          { type: 'Input', displayName: 'Workflow Input', isSerializable: true, isBrowsable: true, properties: {} },
          { type: 'JavaScript', displayName: 'JavaScript', isSerializable: true, isBrowsable: true, properties: {} },
          { type: 'Liquid', displayName: 'Liquid', isSerializable: true, isBrowsable: true, properties: {} },
          { type: 'Json', displayName: 'Json', isSerializable: true, isBrowsable: false, properties: {} },
        ];

  if (!base.some((s) => s.type === 'Input')) {
    const varIdx = base.findIndex((s) => s.type === 'Variable');
    const inputOption: ExpressionDescriptorModel = {
      type: 'Input',
      displayName: 'Workflow Input',
      isSerializable: true,
      isBrowsable: true,
      properties: {},
    };
    if (varIdx >= 0) {
      base.splice(varIdx + 1, 0, inputOption);
    } else {
      base.push(inputOption);
    }
  }

  return base;
}

export const elsaInputAdapter = {
  defaultTypes: DEFAULT_ELSA_TYPE_DESCRIPTORS,
  defaultStorageDrivers: DEFAULT_ELSA_STORAGE_DRIVERS,
  uiHints: ELSA_INPUT_UI_HINTS,
  normalizeDefinitions: normalizeInputDefinitions,
  serializeDefinition: serializeInputDefinition,
  toWireStorageDriver: toElsaStorageDriverWireValue,
  resolveMatchingStorageDriver: resolveMatchingStorageDriverTypeName,
  formatStorageDriverName: formatStorageDriverDisplayName,
  isPersistableStorageDriver: isPersistableInputStorageDriver,
  isWrapped: isWrappedInputValue,
  readWrapped: readWrappedInput,
  buildWrapped: buildWrappedInput,
  isInputDefinitionObject,
  resolveExpressionName: resolveInputExpressionName,
  buildExpressionValue: buildInputExpressionValue,
  syncExpressionRef: syncExpressionInputRef,
  inferControlKind: inferInputControlKind,
  fromForm: buildInputPayloadFromForm,
  toForm: parseJsonToFormState,
  toRuntimeDictionary: buildRuntimeInputDictionary,
  mergeSyntaxes: mergeSerializableSyntaxes,
} as const;

export const elsaOutputAdapter = {
  normalizeDefinitions: normalizeOutputDefinitions,
  serializeDefinition: serializeOutputDefinition,
  readBound: readBoundOutput,
  buildBound: buildBoundOutput,
  fromExecuteOrInstance: extractWorkflowOutputs,
  toResultEntries: buildOutputResultEntries,
} as const;
