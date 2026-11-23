import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCostCenterFunctionTypesQueryOptions } from '@/core/api/generated/hooks/costCenters/useGetCostCenterFunctionTypes';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { getDocumentTypesQueryOptions } from '@/core/api/generated/hooks/documentTypes/useGetDocumentTypes';
import { getJobFamilyLookupsQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useGetJobFamilyLookups';
import { getJobGradeLookupsQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGradeLookups';
import { getJobLookupsQueryOptions } from '@/core/api/generated/hooks/jobs/useGetJobLookups';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { getOrganizationUnitTypeLookupsQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useGetOrganizationUnitTypeLookups';
import { getDelegationTypesQueryOptions } from '@/core/api/generated/hooks/positionDelegations/useGetDelegationTypes';
import { getPositionLookupsQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionLookups';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import type { CostCenterFunctionTypeResponse } from '@/core/api/generated/types/CostCenterFunctionTypeResponse';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { DelegationTypeResponse } from '@/core/api/generated/types/DelegationTypeResponse';
import type { DocumentTypeResponse } from '@/core/api/generated/types/DocumentTypeResponse';
import type { JobFamilyLookupResponse } from '@/core/api/generated/types/JobFamilyLookupResponse';
import type { JobGradeLookupResponse } from '@/core/api/generated/types/JobGradeLookupResponse';
import type { JobLookupResponse } from '@/core/api/generated/types/JobLookupResponse';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { OrganizationUnitTypeLookupResponse } from '@/core/api/generated/types/OrganizationUnitTypeLookupResponse';
import type { PositionLookupResponse } from '@/core/api/generated/types/PositionLookupResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { scopedQueryOptions, useTenantScope } from '@/core/api/scoped-query';
import {
  LookupSelect,
  type LookupSelectOption,
  type LookupSelectProps,
} from '@/core/components/lookups/lookup-select-base';

type SharedSelectProps = Omit<
  LookupSelectProps,
  'options' | 'isLoading' | 'loadingLabel'
>;

const LOOKUP_STALE_TIME = 60_000;

/* -------------------------------------------------------------------------- */
/* 1. Legal Entity                                                            */
/* -------------------------------------------------------------------------- */

export function useLegalEntityLookupOptions(options?: { enabled?: boolean; pageSize?: number }) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      searchLegalEntitiesQueryOptions({
        query: { PageNumber: 1, PageSize: options?.pageSize ?? 100 },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: LegalEntitySummaryResponse[] = query.data?.items ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((le) => ({
        value: le.refId,
        label: `${le.code} · ${le.legalName}`,
        keywords: [le.code, le.legalName, le.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function LegalEntitySelect({
  emptyLabel = 'Select legal entity…',
  searchPlaceholder = 'Search legal entities…',
  ...props
}: SharedSelectProps) {
  const { options, isLoading } = useLegalEntityLookupOptions();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading legal entities…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Organization Unit                                                       */
/* -------------------------------------------------------------------------- */

export function useOrgUnitLookupOptions(options?: {
  legalEntityRefId?: string;
  activeOnly?: boolean;
  rootOnly?: boolean;
  vacantManagerOnly?: boolean;
  enabled?: boolean;
  pageSize?: number;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: {
          PageNumber: 1,
          PageSize: options?.pageSize ?? 100,
          LegalEntityRefId: options?.legalEntityRefId || undefined,
          IsActive: options?.activeOnly ? true : undefined,
          RootOnly: options?.rootOnly ?? false,
          VacantManagerOnly: options?.vacantManagerOnly ?? false,
        },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: OrganizationUnitSummaryResponse[] = query.data?.items ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((ou) => ({
        value: ou.refId,
        label: `${ou.code} · ${ou.name}${ou.isActive ? '' : ' (Inactive)'}`,
        keywords: [ou.code, ou.name, ou.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function OrgUnitSelect({
  legalEntityRefId,
  activeOnly = false,
  rootOnly = false,
  vacantManagerOnly = false,
  enabled = true,
  emptyLabel = 'Select organization unit…',
  searchPlaceholder = 'Search organization units…',
  ...props
}: SharedSelectProps & {
  legalEntityRefId?: string;
  activeOnly?: boolean;
  rootOnly?: boolean;
  vacantManagerOnly?: boolean;
  enabled?: boolean;
}) {
  const { options, isLoading } = useOrgUnitLookupOptions({
    legalEntityRefId,
    activeOnly,
    rootOnly,
    vacantManagerOnly,
    enabled,
  });

  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading organization units…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Organization Unit Type                                                  */
/* -------------------------------------------------------------------------- */

export function useOrgUnitTypeLookupOptions(options?: {
  activeOnly?: boolean;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitTypeLookupsQueryOptions({
        query: { activeOnly: options?.activeOnly ?? false },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: OrganizationUnitTypeLookupResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((ut) => ({
        value: ut.refId,
        label: `${ut.code} · ${ut.name} (L${String(ut.level)})`,
        keywords: [ut.code, ut.name, ut.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function OrgUnitTypeSelect({
  activeOnly = false,
  emptyLabel = 'Select unit type…',
  searchPlaceholder = 'Search unit types…',
  ...props
}: SharedSelectProps & { activeOnly?: boolean }) {
  const { options, isLoading } = useOrgUnitTypeLookupOptions({ activeOnly });
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading unit types…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Position                                                                */
/* -------------------------------------------------------------------------- */

export function usePositionLookupOptions(options?: {
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  activeOnly?: boolean;
  leadershipOnly?: boolean;
  nonPoolOnly?: boolean;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const nonPoolOnly = options?.nonPoolOnly ?? false;
  const enabled = options?.enabled ?? true;

  const lookupQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionLookupsQueryOptions({
        query: {
          LegalEntityRefId: options?.legalEntityRefId || undefined,
          OrgUnitRefId: options?.orgUnitRefId || undefined,
          ActiveOnly: options?.activeOnly ?? false,
          LeadershipOnly: options?.leadershipOnly ?? false,
        },
      }),
    ),
    enabled: enabled && !nonPoolOnly,
    staleTime: LOOKUP_STALE_TIME,
  });

  const searchQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: {
          PageNumber: 1,
          PageSize: 100,
          LegalEntityRefId: options?.legalEntityRefId || undefined,
          OrgUnitRefId: options?.orgUnitRefId || undefined,
          IsActive: options?.activeOnly ? true : undefined,
          IsLeadership: options?.leadershipOnly ? true : undefined,
        },
      }),
    ),
    enabled: enabled && nonPoolOnly,
    staleTime: LOOKUP_STALE_TIME,
  });

  const lookupItems: PositionLookupResponse[] = lookupQuery.data ?? [];
  const searchItems: PositionSummaryResponse[] = searchQuery.data?.items ?? [];

  const selectOptions = useMemo<LookupSelectOption[]>(() => {
    if (nonPoolOnly) {
      return searchItems
        .filter((pos) => Number(pos.headcount) === 1)
        .map((pos) => ({
          value: pos.refId,
          label: `${pos.code} · ${pos.title}${pos.isActive ? '' : ' (Inactive)'}`,
          keywords: [pos.code, pos.title, pos.intlTitle].filter(Boolean),
        }));
    }
    return lookupItems.map((pos) => ({
      value: pos.refId,
      label: `${pos.code} · ${pos.title}`,
      keywords: [pos.code, pos.title, pos.intlTitle, pos.jobGradeCode].filter(Boolean),
    }));
  }, [lookupItems, nonPoolOnly, searchItems]);

  return {
    isLoading: nonPoolOnly ? searchQuery.isLoading : lookupQuery.isLoading,
    isError: nonPoolOnly ? searchQuery.isError : lookupQuery.isError,
    items: nonPoolOnly ? searchItems : lookupItems,
    options: selectOptions,
  };
}

export function PositionSelect({
  legalEntityRefId,
  orgUnitRefId,
  activeOnly = false,
  leadershipOnly = false,
  nonPoolOnly = false,
  enabled = true,
  emptyLabel = 'Select position…',
  searchPlaceholder = 'Search positions…',
  ...props
}: SharedSelectProps & {
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  activeOnly?: boolean;
  leadershipOnly?: boolean;
  nonPoolOnly?: boolean;
  enabled?: boolean;
}) {
  const { options, isLoading } = usePositionLookupOptions({
    legalEntityRefId,
    orgUnitRefId,
    activeOnly,
    leadershipOnly,
    nonPoolOnly,
    enabled,
  });

  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading positions…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Cost Center                                                             */
/* -------------------------------------------------------------------------- */

export function useCostCenterLookupOptions(options?: {
  legalEntityRefId?: string;
  activeOnly?: boolean;
  enabled?: boolean;
  pageSize?: number;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageNumber: 1,
          PageSize: options?.pageSize ?? 100,
          LegalEntityRefId: options?.legalEntityRefId || undefined,
          IsActive: options?.activeOnly ? true : undefined,
        },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: CostCenterSummaryResponse[] = query.data?.items ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((cc) => ({
        value: cc.refId,
        label: `${cc.code} · ${cc.name}${cc.isActive ? '' : ' (Inactive)'}`,
        keywords: [cc.code, cc.name, cc.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function CostCenterSelect({
  legalEntityRefId,
  activeOnly = false,
  enabled = true,
  emptyLabel = 'Select cost center…',
  searchPlaceholder = 'Search cost centers…',
  ...props
}: SharedSelectProps & {
  legalEntityRefId?: string;
  activeOnly?: boolean;
  enabled?: boolean;
}) {
  const { options, isLoading } = useCostCenterLookupOptions({
    legalEntityRefId,
    activeOnly,
    enabled,
  });

  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading cost centers…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Cost Center Function Type                                               */
/* -------------------------------------------------------------------------- */

export function useCostCenterFunctionTypeLookupOptions(options?: { enabled?: boolean }) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(scope, getCostCenterFunctionTypesQueryOptions()),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: CostCenterFunctionTypeResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((ft) => ({
        value: ft.key,
        label: ft.displayName,
        keywords: [ft.key, ft.displayName, ft.financialStatementLine].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function CostCenterFunctionTypeSelect({
  emptyLabel = 'Select function…',
  searchPlaceholder = 'Search function types…',
  ...props
}: SharedSelectProps) {
  const { options, isLoading } = useCostCenterFunctionTypeLookupOptions();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading function types…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Job                                                                     */
/* -------------------------------------------------------------------------- */

export function useJobLookupOptions(options?: {
  activeOnly?: boolean;
  familyRefId?: string;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobLookupsQueryOptions({
        query: {
          ActiveOnly: options?.activeOnly ?? false,
          FamilyRefId: options?.familyRefId || undefined,
        },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: JobLookupResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((j) => ({
        value: j.refId,
        label: `${j.code} · ${j.name}`,
        keywords: [j.code, j.name, j.intlName, j.jobGradeCode].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function JobSelect({
  activeOnly = false,
  familyRefId,
  emptyLabel = 'Select job…',
  searchPlaceholder = 'Search jobs…',
  ...props
}: SharedSelectProps & {
  activeOnly?: boolean;
  familyRefId?: string;
}) {
  const { options, isLoading } = useJobLookupOptions({ activeOnly, familyRefId });
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading jobs…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Job Family                                                              */
/* -------------------------------------------------------------------------- */

export function useJobFamilyLookupOptions(options?: {
  activeOnly?: boolean;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobFamilyLookupsQueryOptions({
        query: { activeOnly: options?.activeOnly ?? false },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: JobFamilyLookupResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((fam) => ({
        value: fam.refId,
        label: `${fam.code} · ${fam.name}`,
        keywords: [fam.code, fam.name, fam.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function JobFamilySelect({
  activeOnly = false,
  emptyLabel = 'Select job family…',
  searchPlaceholder = 'Search job families…',
  ...props
}: SharedSelectProps & { activeOnly?: boolean }) {
  const { options, isLoading } = useJobFamilyLookupOptions({ activeOnly });
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading job families…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Job Grade                                                               */
/* -------------------------------------------------------------------------- */

export function useJobGradeLookupOptions(options?: {
  activeOnly?: boolean;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobGradeLookupsQueryOptions({
        query: { activeOnly: options?.activeOnly ?? false },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: JobGradeLookupResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((g) => ({
        value: g.refId,
        label: `${g.code} · ${g.name} (Rank ${String(g.rankOrder)})`,
        keywords: [g.code, g.name, g.intlName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function JobGradeSelect({
  activeOnly = false,
  emptyLabel = 'Select job grade…',
  searchPlaceholder = 'Search job grades…',
  ...props
}: SharedSelectProps & { activeOnly?: boolean }) {
  const { options, isLoading } = useJobGradeLookupOptions({ activeOnly });
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading job grades…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Delegation Type                                                        */
/* -------------------------------------------------------------------------- */

export function useDelegationTypeLookupOptions(options?: { enabled?: boolean }) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(scope, getDelegationTypesQueryOptions()),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: DelegationTypeResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((dt) => ({
        value: dt.key,
        label: dt.displayName,
        keywords: [dt.key, dt.displayName].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function DelegationTypeSelect({
  emptyLabel = 'Select delegation type…',
  searchPlaceholder = 'Search delegation types…',
  ...props
}: SharedSelectProps) {
  const { options, isLoading } = useDelegationTypeLookupOptions();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading delegation types…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Document Type                                                          */
/* -------------------------------------------------------------------------- */

export function useDocumentTypeLookupOptions(options?: { enabled?: boolean }) {
  const scope = useTenantScope();
  const query = useQuery({
    ...scopedQueryOptions(scope, getDocumentTypesQueryOptions()),
    enabled: options?.enabled ?? true,
    staleTime: LOOKUP_STALE_TIME,
  });

  const items: DocumentTypeResponse[] = query.data ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items.map((doc) => ({
        value: doc.code,
        label: `${doc.code} · ${doc.name}${doc.module ? ` (${doc.module})` : ''}`,
        keywords: [doc.code, doc.name, doc.module ?? ''].filter(Boolean),
      })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function DocumentTypeSelect({
  emptyLabel = 'All documents',
  searchPlaceholder = 'Search document types…',
  ...props
}: SharedSelectProps) {
  const { options, isLoading } = useDocumentTypeLookupOptions();
  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading document types…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}
