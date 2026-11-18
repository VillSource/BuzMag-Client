import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Variable as VariableIcon } from 'lucide-react';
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
import { Switch } from '@/core/components/ui/switch';
import type {
  ElsaFlowchartActivity,
  StorageDriverDescriptor,
  VariableDefinition,
  VariableTypeDescriptor,
} from '@/modules/workflows/types/elsa.types';
import { createClientId, flattenActivities } from '@/modules/workflows/utils/flowchart-mapper';

interface WorkflowVariablesPanelProps {
  variables: VariableDefinition[];
  activities: ElsaFlowchartActivity[];
  allWorkflowActivities?: ElsaFlowchartActivity[];
  variableTypes: VariableTypeDescriptor[];
  storageDrivers: StorageDriverDescriptor[];
  readOnly?: boolean;
  onChange: (next: VariableDefinition[]) => void;
}

interface VariableFormState {
  id: string | null;
  name: string;
  typeName: string;
  isArray: boolean;
  value: string;
  storageDriverTypeName: string;
}

export function WorkflowVariablesPanel({
  variables,
  activities,
  allWorkflowActivities,
  variableTypes,
  storageDrivers,
  readOnly = false,
  onChange,
}: WorkflowVariablesPanelProps) {
  const defaultDriver = useMemo(() => {
    const sorted = [...storageDrivers].filter((d) => !d.deprecated).sort((a, b) => b.priority - a.priority);
    return sorted[0]?.typeName ?? 'Elsa.Workflows.WorkflowInstanceStorageDriver, Elsa.Workflows.Core';
  }, [storageDrivers]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<VariableFormState>({
    id: null,
    name: '',
    typeName: 'String',
    isArray: false,
    value: '',
    storageDriverTypeName: defaultDriver,
  });

  const groupedTypes = useMemo(() => {
    const map = new Map<string, VariableTypeDescriptor[]>();
    for (const vt of variableTypes) {
      const cat = vt.category || 'Other';
      const arr = map.get(cat) ?? [];
      arr.push(vt);
      map.set(cat, arr);
    }
    return [...map.entries()];
  }, [variableTypes]);

  const allActivities = useMemo(
    () => allWorkflowActivities ?? flattenActivities(activities),
    [allWorkflowActivities, activities],
  );

  const usageMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of variables) {
      let count = 0;
      for (const act of allActivities) {
        const actStr = JSON.stringify(act);
        if (actStr.includes(v.id) || (v.name && actStr.includes(`"${v.name}"`))) {
          count += 1;
        }
      }
      map.set(v.id, count);
    }
    return map;
  }, [variables, allActivities]);

  const openCreate = () => {
    setError(null);
    setForm({
      id: null,
      name: '',
      typeName: variableTypes.find((t) => t.typeName === 'String')?.typeName ?? variableTypes[0]?.typeName ?? 'String',
      isArray: false,
      value: '',
      storageDriverTypeName: defaultDriver,
    });
    setDialogOpen(true);
  };

  const openEdit = (variable: VariableDefinition) => {
    setError(null);
    setForm({
      id: variable.id,
      name: variable.name,
      typeName: variable.typeName,
      isArray: variable.isArray,
      value: variable.value ?? '',
      storageDriverTypeName: variable.storageDriverTypeName ?? defaultDriver,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError('Variable name is required.');
      return;
    }
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmedName)) {
      setError('Use letters, digits, and underscores only (starting with a letter or _).');
      return;
    }
    const duplicate = variables.some(
      (v) => v.name.toLowerCase() === trimmedName.toLowerCase() && v.id !== form.id,
    );
    if (duplicate) {
      setError(`Variable "${trimmedName}" already exists.`);
      return;
    }

    const nextVar: VariableDefinition = {
      id: form.id ?? createClientId('var'),
      name: trimmedName,
      typeName: form.typeName || 'String',
      isArray: form.isArray,
      value: form.value.trim().length > 0 ? form.value : null,
      storageDriverTypeName: form.storageDriverTypeName || defaultDriver,
    };

    if (form.id) {
      onChange(variables.map((v) => (v.id === form.id ? nextVar : v)));
    } else {
      onChange([...variables, nextVar]);
    }
    setDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    onChange(variables.filter((v) => v.id !== id));
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5">
        <div>
          <p className="text-xs font-semibold text-foreground">Workflow Variables</p>
          <p className="text-[11px] text-muted-foreground">
            {variables.length} declared · {variableTypes.length} types available
          </p>
        </div>
        {!readOnly ? (
          <Button size="sm" variant="outline" onClick={openCreate}>
            <Plus className="size-3.5" />
            Add Variable
          </Button>
        ) : null}
      </div>

      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
      >
        <div className="min-w-0 space-y-2 p-3">
          {variables.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
              <VariableIcon className="mb-2 size-5 text-muted-foreground" />
              <p className="text-xs font-medium text-foreground">No workflow variables yet</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Declare variables to bind activity inputs and store outputs across steps.
              </p>
              {!readOnly ? (
                <Button size="sm" variant="outline" className="mt-3" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  Create first variable
                </Button>
              ) : null}
            </div>
          ) : (
            variables.map((variable) => {
              const driverLabel =
                storageDrivers.find((d) => d.typeName === variable.storageDriverTypeName)?.displayName ??
                'Workflow Instance';
              const usedByCount = usageMap.get(variable.id) ?? 0;

              return (
                <div
                  key={variable.id}
                  className="rounded-xl border border-border/80 bg-background/60 p-2.5 transition-colors hover:border-border"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="min-w-0 truncate font-mono text-xs font-semibold text-foreground">
                          {variable.name}
                        </span>
                        <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
                          {variable.typeName}
                          {variable.isArray ? '[]' : ''}
                        </Badge>
                      </div>
                      <p className="mt-1 break-words text-[10px] text-muted-foreground">
                        Storage: {driverLabel}
                        {variable.value ? ` · Default: ${variable.value}` : ''}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground tabular">
                        Referenced by {usedByCount} activity node(s)
                      </p>
                    </div>

                    {!readOnly ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit ${variable.name}`}
                          onClick={() => openEdit(variable)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Delete ${variable.name}`}
                          onClick={() => handleDelete(variable.id)}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Edit Variable' : 'New Workflow Variable'}</DialogTitle>
            <DialogDescription>
              Types and storage drivers are loaded directly from Elsa descriptors.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">
                Variable Name <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. RequesterTier"
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Type</Label>
              <Select
                value={form.typeName}
                onChange={(e) => setForm((prev) => ({ ...prev, typeName: e.target.value }))}
              >
                {groupedTypes.length > 0 ? (
                  groupedTypes.map(([category, types]) => (
                    <optgroup key={category} label={category}>
                      {types.map((t) => (
                        <option key={t.typeName} value={t.typeName}>
                          {t.displayName} ({t.typeName})
                        </option>
                      ))}
                    </optgroup>
                  ))
                ) : (
                  <option value="String">String</option>
                )}
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <div>
                <p className="text-xs font-medium text-foreground">Is Array</p>
                <p className="text-[11px] text-muted-foreground">Store a collection of this type</p>
              </div>
              <Switch
                checked={form.isArray}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, isArray: checked }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Default Value</Label>
              <Input
                value={form.value}
                onChange={(e) => setForm((prev) => ({ ...prev, value: e.target.value }))}
                placeholder="Optional initial value"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Storage Driver</Label>
              <Select
                value={form.storageDriverTypeName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, storageDriverTypeName: e.target.value }))
                }
              >
                {storageDrivers.map((driver) => (
                  <option key={driver.typeName} value={driver.typeName}>
                    {driver.displayName}
                    {driver.deprecated ? ' (Deprecated)' : ''}
                  </option>
                ))}
              </Select>
            </div>

            {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>{form.id ? 'Update Variable' : 'Add Variable'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
