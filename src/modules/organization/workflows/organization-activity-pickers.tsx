import { useState } from 'react';
import { Clock, List, PencilLine } from 'lucide-react';
import {
  LookupSelect,
  useDocumentTypeLookupOptions,
  useOrgUnitLookupOptions,
  usePositionLookupOptions,
  type LookupSelectOption,
} from '@/core/components/lookups';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import type { WorkflowActivityLiteralControlProps } from '@/core/registries/workflow-activity-registry';

function EntityPickerOrManual({
  value,
  disabled,
  placeholder,
  emptyLabel,
  loadingLabel,
  isLoading,
  options,
  onChange,
}: WorkflowActivityLiteralControlProps & {
  emptyLabel: string;
  loadingLabel: string;
  isLoading: boolean;
  options: readonly LookupSelectOption[];
}) {
  const [manualMode, setManualMode] = useState(false);

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {manualMode || (options.length === 0 && !isLoading) ? (
        <Input
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? emptyLabel}
          className="h-8 min-w-0 flex-1 font-mono text-xs"
        />
      ) : (
        <LookupSelect
          value={value}
          disabled={disabled}
          isLoading={isLoading}
          loadingLabel={loadingLabel}
          emptyLabel={emptyLabel}
          options={options}
          onValueChange={onChange}
          className="min-w-0 flex-1"
        />
      )}

      {options.length > 0 ? (
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          disabled={disabled}
          title={manualMode ? 'Switch to list picker' : 'Enter Reference ID manually'}
          aria-label={manualMode ? 'Switch to list picker' : 'Enter Reference ID manually'}
          onClick={() => setManualMode((prev) => !prev)}
          className="h-8 w-8 shrink-0"
        >
          {manualMode ? <List className="size-3.5" /> : <PencilLine className="size-3.5" />}
        </Button>
      ) : null}
    </div>
  );
}

export function PositionRefPicker(props: WorkflowActivityLiteralControlProps) {
  const { items, isLoading } = usePositionLookupOptions({ activeOnly: false });
  const options: LookupSelectOption[] = items.map((pos) => ({
    value: pos.refId,
    label: `${pos.code} — ${pos.title} [${pos.refId}]`,
    keywords: [pos.code, pos.title, pos.refId],
  }));

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Select position..."
      loadingLabel="Loading positions..."
      isLoading={isLoading}
      options={options}
    />
  );
}

export function OrgUnitRefPicker(props: WorkflowActivityLiteralControlProps) {
  const { items, isLoading } = useOrgUnitLookupOptions({ activeOnly: false });
  const options: LookupSelectOption[] = items.map((ou) => ({
    value: ou.refId,
    label: `${ou.code} — ${ou.name}${ou.isActive ? '' : ' (Inactive)'} [${ou.refId}]`,
    keywords: [ou.code, ou.name, ou.refId],
  }));

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Select organization unit..."
      loadingLabel="Loading organization units..."
      isLoading={isLoading}
      options={options}
    />
  );
}

export function DocumentTypeCodePicker(props: WorkflowActivityLiteralControlProps) {
  const { options, isLoading } = useDocumentTypeLookupOptions();

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Any document type (optional)..."
      loadingLabel="Loading document types..."
      isLoading={isLoading}
      options={options}
    />
  );
}

export function UtcTimestampInput({
  value,
  disabled,
  placeholder,
  onChange,
}: WorkflowActivityLiteralControlProps) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <Input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? '2026-11-19T00:00:00Z (optional)'}
        className="h-8 min-w-0 flex-1 font-mono text-xs"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        title="Fill current UTC timestamp"
        onClick={() => onChange(new Date().toISOString())}
        className="h-8 shrink-0 gap-1 px-2 text-[10px]"
      >
        <Clock className="size-3" />
        Now
      </Button>
    </div>
  );
}
