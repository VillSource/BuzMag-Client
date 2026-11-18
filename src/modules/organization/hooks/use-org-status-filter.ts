import { useMemo } from 'react';
import type { DataGridFilter } from '@/modules/organization/components/org-data-table';
import type { WorkspaceSearch } from '@/core/utils/nav-model';

export type OrgActiveFilter = 'all' | 'active' | 'inactive';

/** Reads the `status` search param and exposes the matching API flag and grid filter. */
export function useOrgStatusFilter(
  search: WorkspaceSearch,
  applyFilterPatch: (patch: Partial<WorkspaceSearch>) => void,
) {
  const activeFilter: OrgActiveFilter =
    search.status === 'active' || search.status === 'inactive' ? search.status : 'all';

  const isActiveParam = activeFilter === 'all' ? undefined : activeFilter === 'active';

  const tableFilter = useMemo<DataGridFilter>(
    () => ({
      id: 'status',
      label: 'status',
      value: activeFilter === 'all' ? '' : activeFilter,
      onChange: (value) => applyFilterPatch({ status: value || undefined }),
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
      className: 'sm:w-32',
    }),
    [activeFilter, applyFilterPatch],
  );

  return { activeFilter, isActiveParam, tableFilter };
}
