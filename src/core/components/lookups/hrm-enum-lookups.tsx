import { useMemo } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { scopedQueryOptions, useTenantScope } from '@/core/api/scoped-query';
import {
  LookupSelect,
  type LookupSelectOption,
  type LookupSelectProps,
} from '@/core/components/lookups/lookup-select-base';

export interface SmartEnumItem {
  key: string;
  displayName: string;
  sortOrder: number;
}

export interface ContractTypeItem extends SmartEnumItem {
  requiresEndDate: boolean;
}

export interface EmployeeStatusItem extends SmartEnumItem {
  isEmployed: boolean;
}

export interface EmploymentAssignmentTypeItem extends SmartEnumItem {
  consumesHeadcount: boolean;
}

/* -------------------------------------------------------------------------- */
/* Seed data mirroring backend C# SmartEnum<string> definitions               */
/* Ready to swap each hook's `queryFn` to its live Kubb client in Phase 2     */
/* -------------------------------------------------------------------------- */

export const EMPLOYEE_STATUS_SEED: readonly EmployeeStatusItem[] = [
  { key: 'PROBATION', displayName: 'Probation', sortOrder: 1, isEmployed: true },
  { key: 'ACTIVE', displayName: 'Active', sortOrder: 2, isEmployed: true },
  { key: 'ON_LEAVE', displayName: 'On Leave', sortOrder: 3, isEmployed: true },
  { key: 'SUSPENDED', displayName: 'Suspended', sortOrder: 4, isEmployed: true },
  { key: 'TERMINATED', displayName: 'Terminated', sortOrder: 5, isEmployed: false },
];

export const EMPLOYMENT_TYPE_SEED: readonly SmartEnumItem[] = [
  { key: 'FULL_TIME', displayName: 'Full-Time', sortOrder: 1 },
  { key: 'PART_TIME', displayName: 'Part-Time', sortOrder: 2 },
  { key: 'CONTRACT', displayName: 'Contract', sortOrder: 3 },
  { key: 'INTERN', displayName: 'Intern', sortOrder: 4 },
];

export const EMPLOYMENT_ASSIGNMENT_TYPE_SEED: readonly EmploymentAssignmentTypeItem[] = [
  { key: 'PRIMARY', displayName: 'Primary', sortOrder: 1, consumesHeadcount: true },
  { key: 'SECONDARY', displayName: 'Secondary', sortOrder: 2, consumesHeadcount: true },
  { key: 'ACTING', displayName: 'Acting', sortOrder: 3, consumesHeadcount: false },
  { key: 'SECONDMENT', displayName: 'Secondment', sortOrder: 4, consumesHeadcount: true },
];

export const CONTRACT_TYPE_SEED: readonly ContractTypeItem[] = [
  { key: 'PERMANENT', displayName: 'Permanent', sortOrder: 1, requiresEndDate: false },
  { key: 'FIXED_TERM', displayName: 'Fixed-Term', sortOrder: 2, requiresEndDate: true },
  { key: 'PROBATION', displayName: 'Probation', sortOrder: 3, requiresEndDate: true },
  { key: 'CONTRACTOR', displayName: 'Contractor', sortOrder: 4, requiresEndDate: true },
  { key: 'INTERNSHIP', displayName: 'Internship', sortOrder: 5, requiresEndDate: true },
];

export const CONTRACT_STATUS_SEED: readonly SmartEnumItem[] = [
  { key: 'DRAFT', displayName: 'Draft', sortOrder: 1 },
  { key: 'ACTIVE', displayName: 'Active', sortOrder: 2 },
  { key: 'EXPIRED', displayName: 'Expired', sortOrder: 3 },
  { key: 'RENEWED', displayName: 'Renewed', sortOrder: 4 },
  { key: 'TERMINATED', displayName: 'Terminated', sortOrder: 5 },
];

export const PAY_FREQUENCY_SEED: readonly SmartEnumItem[] = [
  { key: 'MONTHLY', displayName: 'Monthly', sortOrder: 1 },
  { key: 'BIWEEKLY', displayName: 'Bi-Weekly', sortOrder: 2 },
  { key: 'WEEKLY', displayName: 'Weekly', sortOrder: 3 },
  { key: 'DAILY', displayName: 'Daily', sortOrder: 4 },
  { key: 'HOURLY', displayName: 'Hourly', sortOrder: 5 },
];

export const GENDER_SEED: readonly SmartEnumItem[] = [
  { key: 'UNSPECIFIED', displayName: 'Unspecified', sortOrder: 0 },
  { key: 'MALE', displayName: 'Male', sortOrder: 1 },
  { key: 'FEMALE', displayName: 'Female', sortOrder: 2 },
  { key: 'NON_BINARY', displayName: 'Non-Binary', sortOrder: 3 },
];

function useSmartEnumLookup<T extends SmartEnumItem>(
  url: string,
  seed: readonly T[],
) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      queryOptions({
        queryKey: [{ url }] as const,
        queryFn: async () => [...seed].sort((a, b) => a.sortOrder - b.sortOrder),
      }),
    ),
    initialData: () => [...seed].sort((a, b) => a.sortOrder - b.sortOrder),
    staleTime: Infinity,
  });

  const items = query.data ?? [];
  const options = useMemo<LookupSelectOption[]>(
    () =>
      items.map((item) => ({
        value: item.key,
        label: item.displayName,
        keywords: [item.key, item.displayName],
      })),
    [items],
  );

  return { ...query, items, options };
}

/* -------------------------------------------------------------------------- */
/* Query Hooks                                                                */
/* -------------------------------------------------------------------------- */

export function useEmployeeStatusLookup() {
  return useSmartEnumLookup('/api/v1/lookups/employee-status', EMPLOYEE_STATUS_SEED);
}

export function useEmploymentTypeLookup() {
  return useSmartEnumLookup('/api/v1/lookups/employment-type', EMPLOYMENT_TYPE_SEED);
}

export function useEmploymentAssignmentTypeLookup() {
  return useSmartEnumLookup(
    '/api/v1/lookups/employment-assignment-type',
    EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
  );
}

export function useContractTypeLookup() {
  return useSmartEnumLookup('/api/v1/lookups/contract-type', CONTRACT_TYPE_SEED);
}

export function useContractStatusLookup() {
  return useSmartEnumLookup('/api/v1/lookups/contract-status', CONTRACT_STATUS_SEED);
}

export function usePayFrequencyLookup() {
  return useSmartEnumLookup('/api/v1/lookups/pay-frequency', PAY_FREQUENCY_SEED);
}

export function useGenderLookup() {
  return useSmartEnumLookup('/api/v1/lookups/gender', GENDER_SEED);
}

/* -------------------------------------------------------------------------- */
/* Metadata & Label Formatters                                                */
/* -------------------------------------------------------------------------- */

function findEnumItem<T extends SmartEnumItem>(
  items: readonly T[],
  key: string | null | undefined,
): T | undefined {
  if (!key) return undefined;
  const normalized = key.trim().toUpperCase();
  return items.find((item) => item.key === normalized);
}

export function getContractTypeMeta(key: string | null | undefined): ContractTypeItem | undefined {
  return findEnumItem(CONTRACT_TYPE_SEED, key);
}

export function getEmployeeStatusMeta(key: string | null | undefined): EmployeeStatusItem | undefined {
  return findEnumItem(EMPLOYEE_STATUS_SEED, key);
}

export function getEmploymentAssignmentTypeMeta(
  key: string | null | undefined,
): EmploymentAssignmentTypeItem | undefined {
  return findEnumItem(EMPLOYMENT_ASSIGNMENT_TYPE_SEED, key);
}

export function formatSmartEnumDisplay(
  items: readonly SmartEnumItem[],
  key: string | null | undefined,
  fallback = '—',
): string {
  if (!key) return fallback;
  return findEnumItem(items, key)?.displayName ?? key;
}

/* -------------------------------------------------------------------------- */
/* Reusable Select Components                                                 */
/* -------------------------------------------------------------------------- */

type EnumSelectProps = Omit<LookupSelectProps, 'options' | 'isLoading' | 'loadingLabel'>;

export function EmployeeStatusSelect({
  emptyLabel = 'Select status…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useEmployeeStatusLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading statuses…"
      emptyLabel={emptyLabel}
    />
  );
}

export function EmploymentTypeSelect({
  emptyLabel = 'Select employment type…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useEmploymentTypeLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading employment types…"
      emptyLabel={emptyLabel}
    />
  );
}

export function EmploymentAssignmentTypeSelect({
  emptyLabel = 'Select assignment type…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useEmploymentAssignmentTypeLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading assignment types…"
      emptyLabel={emptyLabel}
    />
  );
}

export function ContractTypeSelect({
  emptyLabel = 'Select contract type…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useContractTypeLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading contract types…"
      emptyLabel={emptyLabel}
    />
  );
}

export function ContractStatusSelect({
  emptyLabel = 'Select contract status…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useContractStatusLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading contract statuses…"
      emptyLabel={emptyLabel}
    />
  );
}

export function PayFrequencySelect({
  emptyLabel = 'Select pay frequency…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = usePayFrequencyLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading pay frequencies…"
      emptyLabel={emptyLabel}
    />
  );
}

export function GenderSelect({
  emptyLabel = 'Select gender…',
  ...props
}: EnumSelectProps) {
  const { options, isLoading } = useGenderLookup();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading genders…"
      emptyLabel={emptyLabel}
    />
  );
}
