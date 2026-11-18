import { DataGrid, type DataGridProps } from '@/core/components/ui/data-grid';

export {
  clampGridPageSize,
  DEFAULT_PAGE_SIZE_OPTIONS,
  MAX_GRID_PAGE_SIZE,
  type DataGridFilter,
  type DataGridPaginationState as OrgPaginationState,
  type DataGridProps,
  type DataGridSearchConfig,
} from '@/core/components/ui/data-grid';

/**
 * Organization table wrapper over `DataGrid`.
 * Desktop row actions stay hidden until row hover/focus and float over the record edge;
 * mobile cards collapse row actions into a `(...)` context menu button.
 */
export function OrgDataTable<TData>({ floatingActions = true, ...props }: DataGridProps<TData>) {
  return <DataGrid floatingActions={floatingActions} {...props} />;
}
