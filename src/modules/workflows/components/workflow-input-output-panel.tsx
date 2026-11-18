import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import { Textarea } from '@/core/components/ui/textarea';
import type {
  InputDefinition,
  OutputDefinition,
  StorageDriverDescriptor,
  VariableTypeDescriptor,
} from '@/modules/workflows/types/elsa.types';
import {
  ELSA_INPUT_UI_HINTS,
  formatStorageDriverDisplayName,
  isPersistableInputStorageDriver,
  mergeStorageDriverDescriptors,
  mergeVariableTypeDescriptors,
  resolveMatchingStorageDriverTypeName,
  resolveTypeLabel,
} from '@/modules/workflows/utils/workflow-io-helpers';

interface WorkflowInputOutputPanelProps {
  inputs: InputDefinition[];
  outputs: OutputDefinition[];
  variableTypes: VariableTypeDescriptor[];
  storageDrivers: StorageDriverDescriptor[];
  readOnly?: boolean;
  onChangeInputs: (nextInputs: InputDefinition[]) => void;
  onChangeOutputs: (nextOutputs: OutputDefinition[]) => void;
}

interface IoFormState {
  target: 'input' | 'output';
  originalName: string | null;
  name: string;
  displayName: string;
  type: string;
  uiHint: string;
  storageDriverType: string;
  category: string;
  description: string;
}

export function WorkflowInputOutputPanel({
  inputs,
  outputs,
  variableTypes,
  storageDrivers,
  readOnly = false,
  onChangeInputs,
  onChangeOutputs,
}: WorkflowInputOutputPanelProps) {
  const mergedTypes = useMemo(() => mergeVariableTypeDescriptors(variableTypes), [variableTypes]);
  const mergedDrivers = useMemo(
    () => mergeStorageDriverDescriptors(storageDrivers),
    [storageDrivers],
  );

  const defaultDriver = useMemo(() => {
    const sorted = [...mergedDrivers]
      .filter((d) => !d.deprecated)
      .sort((a, b) => b.priority - a.priority);
    return sorted[0]?.typeName ?? 'Elsa.Workflows.WorkflowInstanceStorageDriver, Elsa.Workflows.Core';
  }, [mergedDrivers]);

  const groupedTypes = useMemo(() => {
    const map = new Map<string, VariableTypeDescriptor[]>();
    for (const vt of mergedTypes) {
      const cat = vt.category || 'Other';
      const arr = map.get(cat) ?? [];
      arr.push(vt);
      map.set(cat, arr);
    }
    return [...map.entries()];
  }, [mergedTypes]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<IoFormState>({
    target: 'input',
    originalName: null,
    name: '',
    displayName: '',
    type: 'String',
    uiHint: '',
    storageDriverType: defaultDriver,
    category: 'Primitives',
    description: '',
  });

  const openCreate = (target: 'input' | 'output') => {
    setError(null);
    setForm({
      target,
      originalName: null,
      name: '',
      displayName: '',
      type: mergedTypes.find((t) => t.typeName === 'String')?.typeName ?? mergedTypes[0]?.typeName ?? 'String',
      uiHint: '',
      storageDriverType: defaultDriver,
      category: 'Primitives',
      description: '',
    });
    setDialogOpen(true);
  };

  const openEditInput = (item: InputDefinition) => {
    setError(null);
    const name = (item.name ?? '').trim();
    setForm({
      target: 'input',
      originalName: name,
      name,
      displayName: item.displayName ?? name,
      type: resolveTypeLabel(item.type),
      uiHint: item.uiHint ?? '',
      storageDriverType: resolveMatchingStorageDriverTypeName(
        item.storageDriverType,
        mergedDrivers,
        defaultDriver,
      ),
      category: item.category ?? 'Primitives',
      description: item.description ?? '',
    });
    setDialogOpen(true);
  };

  const openEditOutput = (item: OutputDefinition) => {
    setError(null);
    const name = (item.name ?? '').trim();
    setForm({
      target: 'output',
      originalName: name,
      name,
      displayName: item.displayName ?? name,
      type: resolveTypeLabel(item.type),
      uiHint: '',
      storageDriverType: defaultDriver,
      category: item.category ?? 'Primitives',
      description: item.description ?? '',
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError(`${form.target === 'input' ? 'Input' : 'Output'} name is required.`);
      return;
    }
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmedName)) {
      setError('Use letters, digits, and underscores only (starting with a letter or _).');
      return;
    }

    const list = form.target === 'input' ? inputs : outputs;
    const duplicate = list.some(
      (entry) =>
        (entry.name ?? '').toLowerCase() === trimmedName.toLowerCase() &&
        entry.name !== form.originalName,
    );
    if (duplicate) {
      setError(
        `${form.target === 'input' ? 'Input' : 'Output'} "${trimmedName}" already exists.`,
      );
      return;
    }

    const displayName = form.displayName.trim() || trimmedName;
    const category = form.category.trim() || 'Primitives';
    const description = form.description.trim() || undefined;

    if (form.target === 'input') {
      const nextItem: InputDefinition = {
        name: trimmedName,
        displayName,
        type: form.type || 'String',
        category,
        ...(description ? { description } : {}),
        ...(form.uiHint ? { uiHint: form.uiHint } : {}),
        ...(form.storageDriverType ? { storageDriverType: form.storageDriverType } : {}),
      };
      if (form.originalName !== null) {
        onChangeInputs(inputs.map((item) => (item.name === form.originalName ? nextItem : item)));
      } else {
        onChangeInputs([...inputs, nextItem]);
      }
    } else {
      const nextItem: OutputDefinition = {
        name: trimmedName,
        displayName,
        type: form.type || 'String',
        category,
        ...(description ? { description } : {}),
      };
      if (form.originalName !== null) {
        onChangeOutputs(outputs.map((item) => (item.name === form.originalName ? nextItem : item)));
      } else {
        onChangeOutputs([...outputs, nextItem]);
      }
    }

    setDialogOpen(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5">
        <div>
          <p className="text-xs font-semibold text-foreground">Workflow Inputs &amp; Outputs</p>
          <p className="text-[11px] text-muted-foreground tabular">
            {inputs.length} input(s) · {outputs.length} output(s)
          </p>
        </div>
      </div>

      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
      >
        <div className="min-w-0 space-y-4 p-3">
          {/* Inputs Section */}
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ArrowDownToLine className="size-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">
                  Inputs ({inputs.length})
                </span>
              </div>
              {!readOnly ? (
                <Button size="sm" variant="outline" onClick={() => openCreate('input')} className="h-7 px-2 text-[11px]">
                  <Plus className="size-3.5" />
                  Add Input
                </Button>
              ) : null}
            </div>

            {inputs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-3 text-center">
                <p className="text-[11px] font-medium text-foreground">No workflow inputs declared</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Declare inputs to prompt callers with a typed UI Form when running this workflow.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {inputs.map((item) => {
                  const name = item.name ?? '';
                  const typeLabel = resolveTypeLabel(item.type);
                  const hintLabel = item.uiHint
                    ? ELSA_INPUT_UI_HINTS.find((h) => h.value === item.uiHint)?.label ?? item.uiHint
                    : null;
                  const driverLabel = formatStorageDriverDisplayName(
                    item.storageDriverType,
                    mergedDrivers,
                  );
                  const persistsToInstance = isPersistableInputStorageDriver(
                    item.storageDriverType,
                  );

                  return (
                    <div
                      key={name}
                      className="rounded-lg border border-border/70 bg-card p-2.5 transition-colors hover:border-border"
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="max-w-full truncate text-xs font-semibold text-foreground">
                              {item.displayName || name}
                            </span>
                            {item.displayName && item.displayName !== name ? (
                              <span className="max-w-full truncate font-mono text-[10px] text-muted-foreground">
                                {name}
                              </span>
                            ) : null}
                            <Badge variant="outline" className="max-w-full truncate px-1.5 py-0 font-mono text-[9px]">
                              {typeLabel}
                            </Badge>
                            {hintLabel ? (
                              <Badge variant="default" className="max-w-full truncate px-1.5 py-0 text-[9px]">
                                {hintLabel}
                              </Badge>
                            ) : null}
                            {!persistsToInstance ? (
                              <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                                Transient (not saved to state)
                              </Badge>
                            ) : null}
                          </div>
                          {item.description ? (
                            <p className="mt-1 break-words text-[10px] text-muted-foreground">{item.description}</p>
                          ) : null}
                          {driverLabel || item.category ? (
                            <p className="mt-1 break-words text-[10px] text-muted-foreground/90">
                              {[item.category, driverLabel ? `Storage: ${driverLabel}` : null]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          ) : null}
                        </div>

                        {!readOnly ? (
                          <div className="flex shrink-0 items-center gap-0.5">
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Edit input ${name}`}
                              onClick={() => openEditInput(item)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Delete input ${name}`}
                              onClick={() =>
                                onChangeInputs(inputs.filter((entry) => entry.name !== name))
                              }
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Outputs Section */}
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ArrowUpFromLine className="size-3.5 text-success" />
                <span className="text-xs font-semibold text-foreground">
                  Outputs ({outputs.length})
                </span>
              </div>
              {!readOnly ? (
                <Button size="sm" variant="outline" onClick={() => openCreate('output')} className="h-7 px-2 text-[11px]">
                  <Plus className="size-3.5" />
                  Add Output
                </Button>
              ) : null}
            </div>

            {outputs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-3 text-center">
                <p className="text-[11px] font-medium text-foreground">No workflow outputs declared</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Declare named outputs returned by the workflow execution result.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {outputs.map((item) => {
                  const name = item.name ?? '';
                  const typeLabel = resolveTypeLabel(item.type);

                  return (
                    <div
                      key={name}
                      className="rounded-lg border border-border/70 bg-card p-2.5 transition-colors hover:border-border"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-foreground">
                              {item.displayName || name}
                            </span>
                            {item.displayName && item.displayName !== name ? (
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {name}
                              </span>
                            ) : null}
                            <Badge variant="outline" className="px-1.5 py-0 font-mono text-[9px]">
                              {typeLabel}
                            </Badge>
                          </div>
                          {item.description ? (
                            <p className="mt-1 text-[10px] text-muted-foreground">{item.description}</p>
                          ) : null}
                          {item.category ? (
                            <p className="mt-1 text-[10px] text-muted-foreground/90">
                              {item.category}
                            </p>
                          ) : null}
                        </div>

                        {!readOnly ? (
                          <div className="flex shrink-0 items-center gap-0.5">
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Edit output ${name}`}
                              onClick={() => openEditOutput(item)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Delete output ${name}`}
                              onClick={() =>
                                onChangeOutputs(outputs.filter((entry) => entry.name !== name))
                              }
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/35 px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
            Read inputs in expressions via <code className="font-mono text-foreground">getInput(&apos;Name&apos;)</code>{' '}
            (JS), <code className="font-mono text-foreground">{'{{ Input.Name }}'}</code> (Liquid), or the{' '}
            <strong className="font-medium text-foreground">Input</strong> syntax picker. Write outputs using{' '}
            <code className="font-mono text-foreground">Elsa.SetOutput</code>.
          </div>
        </div>
      </ScrollArea>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form.originalName !== null
                ? `Edit Workflow ${form.target === 'input' ? 'Input' : 'Output'}`
                : `New Workflow ${form.target === 'input' ? 'Input' : 'Output'}`}
            </DialogTitle>
            <DialogDescription>
              {form.target === 'input'
                ? 'Define an input argument accepted when starting or running this workflow.'
                : 'Define a typed result value emitted when this workflow finishes.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="io-name" className="text-xs">
                  Name (Identifier) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="io-name"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder={form.target === 'input' ? 'e.g. CustomerId' : 'e.g. ApprovalResult'}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="io-display-name" className="text-xs">
                  Display Name
                </Label>
                <Input
                  id="io-display-name"
                  value={form.displayName}
                  onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                  placeholder={form.target === 'input' ? 'Customer ID' : 'Approval Result'}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="io-type" className="text-xs">
                  Data Type
                </Label>
                <Select
                  id="io-type"
                  value={form.type}
                  onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                >
                  {groupedTypes.map(([category, types]) => (
                    <optgroup key={category} label={category}>
                      {types.map((t) => (
                        <option key={t.typeName} value={t.typeName}>
                          {t.displayName} ({t.typeName})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="io-category" className="text-xs">
                  Category
                </Label>
                <Input
                  id="io-category"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="Primitives"
                  className="text-xs"
                />
              </div>
            </div>

            {form.target === 'input' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="io-ui-hint" className="text-xs">
                    UI Hint
                  </Label>
                  <Select
                    id="io-ui-hint"
                    value={form.uiHint}
                    onChange={(e) => setForm((prev) => ({ ...prev, uiHint: e.target.value }))}
                  >
                    {ELSA_INPUT_UI_HINTS.map((hint) => (
                      <option key={hint.value || 'auto'} value={hint.value}>
                        {hint.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="io-storage-driver" className="text-xs">
                    Storage Driver
                  </Label>
                  <Select
                    id="io-storage-driver"
                    value={form.storageDriverType}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, storageDriverType: e.target.value }))
                    }
                  >
                    {mergedDrivers.map((driver) => (
                      <option key={driver.typeName} value={driver.typeName}>
                        {driver.displayName}
                        {driver.deprecated ? ' (Deprecated)' : ''}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="io-description" className="text-xs">
                Description
              </Label>
              <Textarea
                id="io-description"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Shown as helper text when running the workflow..."
                className="text-xs"
              />
            </div>

            {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {form.originalName !== null
                ? `Update ${form.target === 'input' ? 'Input' : 'Output'}`
                : `Add ${form.target === 'input' ? 'Input' : 'Output'}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
