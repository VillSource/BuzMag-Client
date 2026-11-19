import { useMemo, useState } from 'react';
import { useQuery, type QueryKey } from '@tanstack/react-query';
import { Clock, List, PencilLine } from 'lucide-react';
import { getDocumentTypesQueryOptions } from '@/core/api/generated/hooks/documentTypes/useGetDocumentTypes';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Select } from '@/core/components/ui/select';
import type { WorkflowActivityLiteralControlProps } from '@/core/registries/workflow-activity-registry';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';

function useOrgPickerScope() {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const effectiveUserId = impersonatedUserId ?? userId;

  return useMemo(
    () => ({ tenantId, language, effectiveUserId }),
    [tenantId, language, effectiveUserId],
  );
}

function scopedOrgPickerQuery<TOptions extends { queryKey: QueryKey }>(
  scope: ReturnType<typeof useOrgPickerScope>,
  options: TOptions,
): TOptions {
  return {
    ...options,
    queryKey: [scope, ...options.queryKey] as unknown as TOptions['queryKey'],
  };
}

interface EntityOption {
  value: string;
  label: string;
}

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
  options: EntityOption[];
}) {
  const [manualMode, setManualMode] = useState(false);

  const hasCustomValue = Boolean(value && !options.some((opt) => opt.value === value));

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
        <Select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1"
        >
          <option value="">{isLoading ? loadingLabel : emptyLabel}</option>
          {hasCustomValue ? (
            <option value={value}>{value} (Custom)</option>
          ) : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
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
  const scope = useOrgPickerScope();
  const query = useQuery({
    ...scopedOrgPickerQuery(
      scope,
      searchPositionsQueryOptions({ query: { PageNumber: 1, PageSize: 100 } }),
    ),
    staleTime: 60_000,
  });

  const options = useMemo<EntityOption[]>(() => {
    const items = query.data?.items ?? [];
    return items.map((pos) => ({
      value: pos.refId,
      label: `${pos.code} — ${pos.title}${pos.isActive ? '' : ' (Inactive)'} [${pos.refId}]`,
    }));
  }, [query.data]);

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Select position..."
      loadingLabel="Loading positions..."
      isLoading={query.isLoading}
      options={options}
    />
  );
}

export function OrgUnitRefPicker(props: WorkflowActivityLiteralControlProps) {
  const scope = useOrgPickerScope();
  const query = useQuery({
    ...scopedOrgPickerQuery(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: { PageNumber: 1, PageSize: 100, RootOnly: false, VacantManagerOnly: false },
      }),
    ),
    staleTime: 60_000,
  });

  const options = useMemo<EntityOption[]>(() => {
    const items = query.data?.items ?? [];
    return items.map((ou) => ({
      value: ou.refId,
      label: `${ou.code} — ${ou.name}${ou.isActive ? '' : ' (Inactive)'} [${ou.refId}]`,
    }));
  }, [query.data]);

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Select organization unit..."
      loadingLabel="Loading organization units..."
      isLoading={query.isLoading}
      options={options}
    />
  );
}

export function DocumentTypeCodePicker(props: WorkflowActivityLiteralControlProps) {
  const scope = useOrgPickerScope();
  const query = useQuery({
    ...scopedOrgPickerQuery(scope, getDocumentTypesQueryOptions()),
    staleTime: 60_000,
  });

  const options = useMemo<EntityOption[]>(() => {
    const items = query.data ?? [];
    return items.map((dt) => ({
      value: dt.code,
      label: `${dt.code} — ${dt.name}${dt.module ? ` (${dt.module})` : ''}`,
    }));
  }, [query.data]);

  return (
    <EntityPickerOrManual
      {...props}
      emptyLabel="Any document type (optional)..."
      loadingLabel="Loading document types..."
      isLoading={query.isLoading}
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
