import type {
  ExpressionDescriptorModel,
  InputDefinition,
  OutputDefinition,
  StorageDriverDescriptor,
  VariableTypeDescriptor,
} from '@/modules/workflows/types/elsa.types';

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
    typeName: 'Elsa.Workflows.WorkflowInstanceStorageDriver, Elsa.Workflows.Core',
    displayName: 'Workflow Instance',
    priority: 100,
    deprecated: false,
  },
  {
    typeName: 'Elsa.Workflows.MemoryStorageDriver, Elsa.Workflows.Core',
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
    typeStr === 'dictionary' ||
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

/** Validates and converts Run Dialog UI Form inputs into an Elsa `input` payload dictionary. */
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

/** Builds display rows pairing declared Workflow Outputs with runtime values returned by Execute. */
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
