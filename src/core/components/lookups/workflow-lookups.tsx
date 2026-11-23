import { useMemo } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { scopedQueryOptions, useTenantScope } from '@/core/api/scoped-query';
import {
  LookupSelect,
  type LookupSelectOption,
  type LookupSelectProps,
} from '@/core/components/lookups/lookup-select-base';
import { client } from '@/core/utils/kubb-client';

export interface WorkflowDefinitionLookupItem {
  id?: string;
  definitionId?: string;
  name?: string;
  version?: number;
}

interface WorkflowDefinitionPagedResponse {
  items?: WorkflowDefinitionLookupItem[];
}

export function useWorkflowDefinitionLookupOptions(options?: {
  versionOptions?: 'Latest' | 'Published' | 'Draft' | 'AllVersions';
  pageSize?: number;
  enabled?: boolean;
}) {
  const scope = useTenantScope();
  const versionOptions = options?.versionOptions ?? 'Latest';
  const pageSize = options?.pageSize ?? 100;

  const query = useQuery({
    ...scopedQueryOptions(
      scope,
      queryOptions({
        queryKey: [
          { url: '/api/v1/elsa/workflow-definitions' },
          { Page: 0, PageSize: pageSize, VersionOptions: versionOptions },
        ] as const,
        queryFn: async ({ signal }) => {
          const res = await client<{ 200: WorkflowDefinitionPagedResponse }>({
            method: 'GET',
            url: '/api/v1/elsa/workflow-definitions',
            query: { Page: 0, PageSize: pageSize, VersionOptions: versionOptions },
            signal,
          });
          return res.data;
        },
      }),
    ),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });

  const items = query.data?.items ?? [];
  const selectOptions = useMemo<LookupSelectOption[]>(
    () =>
      items
        .filter((def) => Boolean(def.definitionId))
        .map((def) => ({
          value: def.definitionId ?? '',
          label: `${def.name || def.definitionId} (v${def.version ?? 1})`,
          keywords: [def.name ?? '', def.definitionId ?? ''].filter(Boolean),
        })),
    [items],
  );

  return { ...query, items, options: selectOptions };
}

export function WorkflowDefinitionSelect({
  versionOptions = 'Latest',
  emptyLabel = 'Select workflow definition…',
  searchPlaceholder = 'Search workflow definitions…',
  ...props
}: Omit<LookupSelectProps, 'options' | 'isLoading' | 'loadingLabel'> & {
  versionOptions?: 'Latest' | 'Published' | 'Draft' | 'AllVersions';
}) {
  const { options, isLoading } = useWorkflowDefinitionLookupOptions({ versionOptions });

  return (
    <LookupSelect
      {...props}
      options={options}
      isLoading={isLoading}
      loadingLabel="Loading workflow definitions…"
      emptyLabel={emptyLabel}
      searchPlaceholder={searchPlaceholder}
    />
  );
}
