import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEmployeeQueryOptions } from '@/core/api/generated/hooks/employees/useGetEmployee';
import { getEmployeeLookupsQueryOptions } from '@/core/api/generated/hooks/employees/useGetEmployeeLookups';
import type { EmployeeLookupResponse } from '@/core/api/generated/types/EmployeeLookupResponse';
import { scopedQueryOptions, useTenantScope } from '@/core/api/scoped-query';
import {
  AsyncSearchLookupSelect,
  type AsyncLookupOption,
} from '@/core/components/lookups/lookup-select-base';
import { initials as computeInitials } from '@/core/utils/format';

function formatEmployeeLookupLabel(emp: {
  employeeCode: string;
  firstName: string;
  lastName: string;
  internationalFirstName?: string;
  internationalLastName?: string;
  nickname?: string | null;
}): string {
  const primaryName = `${emp.firstName} ${emp.lastName}`.trim();
  const intlName = `${emp.internationalFirstName ?? ''} ${emp.internationalLastName ?? ''}`.trim();
  const display = primaryName || intlName || emp.employeeCode;
  return `${emp.employeeCode} · ${display}${emp.nickname ? ` (${emp.nickname})` : ''}`;
}

function mapEmployeeLookupToOption(emp: EmployeeLookupResponse): AsyncLookupOption {
  const fullName = `${emp.firstName} ${emp.lastName}`.trim();
  const subtitleParts = [emp.workEmail, emp.primaryPositionTitle].filter(Boolean);
  return {
    value: emp.refId,
    label: formatEmployeeLookupLabel(emp),
    subtitle: subtitleParts.join(' · ') || undefined,
    avatarUrl: emp.avatarUrl,
    initials: computeInitials(fullName || emp.employeeCode) || 'EM',
    badge: emp.isActive ? emp.status : 'Inactive',
    badgeVariant: emp.isActive ? 'secondary' : 'outline',
  };
}

export function useEmployeeLookupOptions(options?: {
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  keyword?: string;
  activeOnly?: boolean;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      getEmployeeLookupsQueryOptions({
        query: {
          LegalEntityRefId: options?.legalEntityRefId || undefined,
          OrgUnitRefId: options?.orgUnitRefId || undefined,
          Keyword: options?.keyword?.trim() || undefined,
          ActiveOnly: options?.activeOnly ?? true,
        },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });

  const items: EmployeeLookupResponse[] = query.data ?? [];
  const asyncOptions = useMemo(
    () => items.map(mapEmployeeLookupToOption),
    [items],
  );

  return { ...query, items, options: asyncOptions };
}

export interface EmployeeLookupSelectProps {
  value: string;
  onValueChange: (value: string, employee?: EmployeeLookupResponse | null) => void;
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  activeOnly?: boolean;
  excludeIds?: ReadonlySet<string> | readonly string[];
  allowClear?: boolean;
  disabled?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
}

/**
 * Server-side debounced searchable dropdown for selecting an Employee
 * (`GET /api/v1/employee-directory/employees/lookups`), with automatic detail
 * hydration when an initial `value` is outside the active search results.
 */
export function EmployeeLookupSelect({
  value,
  onValueChange,
  legalEntityRefId,
  orgUnitRefId,
  activeOnly = true,
  excludeIds,
  allowClear = true,
  disabled = false,
  placeholder = 'Select employee…',
  searchPlaceholder = 'Search by name, code, or email…',
  emptyMessage = 'No employees found.',
  className,
  triggerClassName,
  contentClassName,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: EmployeeLookupSelectProps) {
  const scope = useTenantScope();
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(searchText.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const { items, options, isLoading } = useEmployeeLookupOptions({
    legalEntityRefId,
    orgUnitRefId,
    keyword: debouncedKeyword,
    activeOnly,
    enabled: open || Boolean(value),
  });

  const excludedSet = useMemo(() => {
    if (!excludeIds) return null;
    return excludeIds instanceof Set ? excludeIds : new Set(excludeIds);
  }, [excludeIds]);

  const visibleOptions = useMemo(() => {
    if (!excludedSet) return options;
    return options.filter((opt) => !excludedSet.has(opt.value) || opt.value === value);
  }, [excludedSet, options, value]);

  const matchedItem = items.find((item) => item.refId === value) ?? null;

  const selectedDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getEmployeeQueryOptions({ path: { refId: value } })),
    enabled: Boolean(value) && !matchedItem,
    staleTime: 60_000,
    retry: false,
  });

  const selectedOption = useMemo<AsyncLookupOption | null>(() => {
    if (!value) return null;
    if (matchedItem) return mapEmployeeLookupToOption(matchedItem);
    const detail = selectedDetailQuery.data;
    if (!detail) return null;
    const fullName = `${detail.firstName} ${detail.lastName}`.trim();
    return {
      value: detail.refId,
      label: formatEmployeeLookupLabel(detail),
      subtitle: detail.workEmail,
      avatarUrl: detail.avatarUrl,
      initials: computeInitials(fullName || detail.employeeCode) || 'EM',
      badge: detail.isActive ? detail.status : 'Inactive',
      badgeVariant: detail.isActive ? 'secondary' : 'outline',
    };
  }, [matchedItem, selectedDetailQuery.data, value]);

  return (
    <AsyncSearchLookupSelect
      id={id}
      name={name}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      value={value}
      onValueChange={(nextRefId) => {
        const picked = items.find((item) => item.refId === nextRefId) ?? null;
        onValueChange(nextRefId, picked);
      }}
      options={visibleOptions}
      selectedOption={selectedOption}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      open={open}
      onOpenChange={setOpen}
      isLoading={isLoading}
      disabled={disabled}
      allowClear={allowClear}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      className={className}
      triggerClassName={triggerClassName}
      contentClassName={contentClassName}
    />
  );
}
