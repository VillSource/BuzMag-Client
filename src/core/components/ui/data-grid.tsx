import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getGroupedRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ExpandedState,
  type GroupingState,
  type PaginationState,
  type Row,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  Columns3,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/core/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
import { Input } from '@/core/components/ui/input';
import { EmptyState } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import { Skeleton } from '@/core/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/core/components/ui/table';
import { cn } from '@/core/utils/cn';

export const MAX_GRID_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 15, 20, 50, 100] as const;

export function clampGridPageSize(size: number): number {
  if (!Number.isFinite(size) || size < 1) return 15;
  return Math.min(MAX_GRID_PAGE_SIZE, Math.floor(size));
}

export interface DataGridFilterOption {
  label: string;
  value: string;
}

export type DataGridFilter =
  | {
      type?: 'select';
      id: string;
      label: string;
      value: string;
      onChange: (value: string) => void;
      options: DataGridFilterOption[];
      allLabel?: string;
      className?: string;
    }
  | {
      type: 'text';
      id: string;
      label: string;
      value: string;
      onChange: (value: string) => void;
      placeholder?: string;
      className?: string;
    };

export interface DataGridSearchConfig {
  value?: string;
  onChange?: (value: string) => void;
  filterLocally?: boolean;
  placeholder?: string;
}

export interface DataGridPaginationState {
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
}

export interface DataGridProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  emptyIcon?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  grouping?: GroupingState;
  formatGroupValue?: (columnId: string, value: unknown) => string;
  pagination?: DataGridPaginationState;
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  search?: boolean | DataGridSearchConfig;
  filters?: DataGridFilter[];
  toolbarEnd?: ReactNode;
  enableColumnVisibility?: boolean;
  floatingActions?: boolean;
  /** Fill available viewport height on md+ with pinned toolbar/pagination and sticky table header. */
  fillViewport?: boolean;
  className?: string;
  onRowClick?: (row: TData) => void;
  getRowId?: (row: TData, index: number) => string;
}

const STATUS_COLUMN_IDS = new Set(['isActive', 'isRevoked']);
const EMPTY_GROUPING: GroupingState = [];
const EMPTY_FILTERS: DataGridFilter[] = [];

const COMPACT_GROUPED_COL_WIDTHS: Record<string, number> = {
  code: 128,
  headcount: 116,
  rankOrder: 96,
  level: 96,
  isActive: 150,
  isRevoked: 140,
  actions: 168,
};

function getGroupedColumnWidth<TData>(
  column: Column<TData, unknown>,
  floatingActions = false,
): string | undefined {
  if (floatingActions && column.id === 'actions') {
    return '0px';
  }
  if (typeof column.columnDef.size === 'number') {
    return `${column.columnDef.size}px`;
  }
  const fixed = COMPACT_GROUPED_COL_WIDTHS[column.id];
  return fixed !== undefined ? `${fixed}px` : undefined;
}

function buildPageWindow(current: number, total: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
}

function MobileActionMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className="relative hidden shrink-0 has-[button,a,[role=button]]:block"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Row actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="size-7 text-muted-foreground hover:text-foreground"
      >
        <MoreHorizontal className="size-4" />
      </Button>

      <div
        role="menu"
        onClickCapture={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest('button, a, [role="button"], [role="menuitem"]')) {
            queueMicrotask(() => setOpen(false));
          }
        }}
        className={cn(
          'absolute right-0 top-full z-30 mt-1 min-w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-float animate-scale-in',
          '[&>div]:flex [&>div]:flex-col [&>div]:items-stretch [&>div]:gap-0.5',
          '[&_button]:h-auto [&_button]:w-full [&_button]:justify-start [&_button]:gap-2 [&_button]:rounded-md [&_button]:px-2 [&_button]:py-1.5 [&_button]:text-left [&_button]:text-sm [&_button]:font-normal',
          '[&_button[title]:not(:has(>span:not(.hidden)))]:after:content-[attr(title)]',
          open ? 'block' : 'hidden',
        )}
      >
        {children}
      </div>
    </div>
  );
}

function renderMobileCard<TData>(
  row: Row<TData>,
  onRowClick?: (row: TData) => void,
  floatingActions = false,
) {
  const cells = row.getVisibleCells();
  const actionCell = cells.find((c) => c.column.id === 'actions');
  const statusCell = cells.find((c) => STATUS_COLUMN_IDS.has(c.column.id));
  const dataCells = cells.filter(
    (c) => c.column.id !== 'actions' && !STATUS_COLUMN_IDS.has(c.column.id),
  );

  const primaryCell = dataCells[0];
  const secondaryCell = dataCells[1];
  const metaCells = dataCells.slice(2);

  return (
    <div
      key={row.id}
      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
      className={cn(
        'rounded-xl border border-border/75 bg-card p-3.5 shadow-xs transition-colors',
        onRowClick ? 'cursor-pointer active:bg-muted/50' : undefined,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          {primaryCell ? (
            <div className="text-xs text-muted-foreground">
              {flexRender(primaryCell.column.columnDef.cell, primaryCell.getContext())}
            </div>
          ) : null}
          {secondaryCell ? (
            <div className="text-sm font-medium text-foreground">
              {flexRender(secondaryCell.column.columnDef.cell, secondaryCell.getContext())}
            </div>
          ) : null}
        </div>
        {statusCell || (actionCell && floatingActions) ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {statusCell ? (
              <div className="shrink-0">
                {flexRender(statusCell.column.columnDef.cell, statusCell.getContext())}
              </div>
            ) : null}
            {actionCell && floatingActions ? (
              <MobileActionMenu>
                {flexRender(actionCell.column.columnDef.cell, actionCell.getContext())}
              </MobileActionMenu>
            ) : null}
          </div>
        ) : null}
      </div>

      {metaCells.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border/50 pt-2.5">
          {metaCells.map((cell) => {
            const header = cell.column.columnDef.header;
            const label = typeof header === 'string' ? header : cell.column.id;
            return (
              <div key={cell.id} className="min-w-0 space-y-0.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {label}
                </div>
                <div className="break-words text-xs text-foreground">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {actionCell && !floatingActions ? (
        <div
          className="mt-3 flex flex-wrap items-center justify-end gap-1 border-t border-border/50 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          {flexRender(actionCell.column.columnDef.cell, actionCell.getContext())}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Reusable shadcn/ui + TanStack Table DataGrid supporting:
 * - Global search (server-controlled or client-side)
 * - Declarative column/toolbar filters with reset
 * - Column sorting (desktop headers + mobile sort selector)
 * - Column visibility toggles
 * - User-selectable rows per page (capped at 100) + adaptive pagination bar
 * - Grouping + responsive mobile card layout
 */
export function DataGrid<TData>({
  data,
  columns,
  isLoading = false,
  isError = false,
  error = null,
  onRetry,
  emptyIcon = 'Database',
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or create a new record.',
  emptyAction,
  grouping = EMPTY_GROUPING,
  formatGroupValue,
  pagination,
  defaultPageSize = 15,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  search = true,
  filters = EMPTY_FILTERS,
  toolbarEnd,
  enableColumnVisibility = true,
  floatingActions = true,
  fillViewport = false,
  className,
  onRowClick,
  getRowId,
}: DataGridProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>(true);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [internalGlobalFilter, setInternalGlobalFilter] = useState('');
  const [clientPagination, setClientPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: clampGridPageSize(defaultPageSize),
  });

  const isServerPaged = Boolean(pagination);
  const isControlledSearch = typeof search === 'object' && typeof search.onChange === 'function';
  const useClientGlobalFilter =
    !isControlledSearch || Boolean((search as DataGridSearchConfig).filterLocally);
  const searchEnabled = search !== false;
  const searchPlaceholder =
    typeof search === 'object' && search.placeholder
      ? search.placeholder
      : 'Search records…';
  const searchValue = isControlledSearch
    ? ((search as DataGridSearchConfig).value ?? '')
    : internalGlobalFilter;

  const handleSearchChange = (next: string) => {
    if (isControlledSearch) {
      (search as DataGridSearchConfig).onChange?.(next);
    } else {
      setInternalGlobalFilter(next);
      setClientPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  };

  const isGrouped = grouping.length > 0;
  const groupingKey = grouping.join('\u0000');

  useEffect(() => {
    setExpanded(true);
  }, [groupingKey]);

  const sanitizedSizeOptions = useMemo(() => {
    const raw = pagination?.pageSizeOptions ?? pageSizeOptions;
    const valid = Array.from(new Set(raw.map(clampGridPageSize))).sort((a, b) => a - b);
    return valid.length > 0 ? valid : [...DEFAULT_PAGE_SIZE_OPTIONS];
  }, [pagination?.pageSizeOptions, pageSizeOptions]);

  const table = useReactTable({
    data,
    columns,
    initialState: {
      expanded: true,
    },
    state: {
      sorting,
      grouping,
      expanded,
      columnVisibility,
      columnFilters,
      globalFilter: useClientGlobalFilter
        ? isControlledSearch
          ? searchValue
          : internalGlobalFilter
        : '',
      ...(isServerPaged ? {} : { pagination: clientPagination }),
    },
    groupedColumnMode: 'remove',
    autoResetExpanded: false,
    manualPagination: isServerPaged,
    pageCount: isServerPaged ? Math.max(1, pagination?.totalPages ?? 1) : undefined,
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setInternalGlobalFilter,
    ...(isServerPaged ? {} : { onPaginationChange: setClientPagination }),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    ...(isServerPaged ? {} : { getPaginationRowModel: getPaginationRowModel() }),
    getRowId,
  });

  const hasActiveFilters =
    searchValue.trim().length > 0 || filters.some((f) => f.value.trim().length > 0);

  const handleResetFilters = () => {
    handleSearchChange('');
    for (const f of filters) {
      if (f.value) f.onChange('');
    }
    setColumnFilters([]);
  };

  const groupingSet = new Set(grouping);
  const visibleLeafColumns = table.getVisibleLeafColumns();

  const hideableColumns = table
    .getAllLeafColumns()
    .filter(
      (col) =>
        col.getCanHide() &&
        !groupingSet.has(col.id) &&
        col.id !== 'actions' &&
        typeof col.columnDef.header === 'string',
    );

  const sortableColumns = visibleLeafColumns.filter(
    (col) => col.getCanSort() && typeof col.columnDef.header === 'string',
  );

  const activeSort = sorting[0];
  const rows = table.getRowModel().rows;
  const groupedRows = rows.filter((row) => row.getIsGrouped());
  const allGroupsExpanded =
    groupedRows.length > 0 && groupedRows.every((row) => row.getIsExpanded());

  const currentPage = isServerPaged
    ? Math.max(1, pagination!.pageNumber)
    : clientPagination.pageIndex + 1;
  const currentPageSize = isServerPaged
    ? clampGridPageSize(pagination!.pageSize)
    : clientPagination.pageSize;
  const totalCount = isServerPaged
    ? pagination!.totalCount
    : table.getFilteredRowModel().rows.length;
  const totalPages = isServerPaged
    ? Math.max(1, pagination!.totalPages)
    : Math.max(1, table.getPageCount());

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * currentPageSize + 1;
  const rangeEnd = Math.min(totalCount, currentPage * currentPageSize);

  const goToPage = (page: number) => {
    const clamped = Math.min(totalPages, Math.max(1, page));
    if (isServerPaged) {
      pagination!.onPageChange(clamped);
    } else {
      table.setPageIndex(clamped - 1);
    }
  };

  const changePageSize = (nextSize: number) => {
    const safeSize = clampGridPageSize(nextSize);
    if (isServerPaged) {
      pagination!.onPageSizeChange?.(safeSize);
    } else {
      table.setPageSize(safeSize);
      table.setPageIndex(0);
    }
  };

  const resolveGroupMeta = (row: Row<TData>) => {
    const colId = row.groupingColumnId ?? '';
    const rawHeader = colId ? table.getColumn(colId)?.columnDef.header : undefined;
    const dimension = typeof rawHeader === 'string' ? rawHeader : undefined;
    const rawValue = row.groupingValue;
    const isUnassigned =
      rawValue === null ||
      rawValue === undefined ||
      rawValue === '' ||
      rawValue === 'null' ||
      rawValue === 'undefined';
    const value = isUnassigned
      ? 'Unassigned'
      : formatGroupValue
        ? formatGroupValue(colId, rawValue)
        : String(rawValue);
    const count = row.getLeafRows().filter((sub) => !sub.getIsGrouped()).length;
    return { dimension, value, count };
  };

  const showToolbar =
    searchEnabled ||
    filters.length > 0 ||
    Boolean(toolbarEnd) ||
    enableColumnVisibility ||
    (isGrouped && groupedRows.length > 0);

  return (
    <div
      className={cn(
        fillViewport ? 'flex flex-col md:min-h-0 md:flex-1' : 'space-y-3',
        className,
      )}
    >
      {/* Toolbar: Global Search + Filters + Grouping/Extras + Column Visibility */}
      {showToolbar ? (
        <div
          className={cn(
            'flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between',
            fillViewport && 'shrink-0 border-b border-border/60 bg-card/40 px-3 py-2 sm:px-4',
          )}
        >
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {searchEnabled ? (
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchValue}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-8 pl-8 pr-7 text-xs"
                />
                {searchValue ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {filters.map((filter) =>
              filter.type === 'text' ? (
                <Input
                  key={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  placeholder={filter.placeholder ?? filter.label}
                  aria-label={filter.label}
                  className={cn('h-8 w-full text-xs sm:w-32', filter.className)}
                />
              ) : (
                <Select
                  key={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  aria-label={filter.label}
                  className={cn('h-8 w-full text-xs sm:w-44', filter.className)}
                >
                  <option value="">{filter.allLabel ?? `All ${filter.label}`}</option>
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              ),
            )}

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3" />
                Reset
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isGrouped && groupedRows.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => table.toggleAllRowsExpanded(!allGroupsExpanded)}
                className="h-8 text-xs"
              >
                {allGroupsExpanded ? (
                  <>
                    <ChevronsDownUp className="size-3.5" />
                    Collapse all
                  </>
                ) : (
                  <>
                    <ChevronsUpDown className="size-3.5" />
                    Expand all
                  </>
                )}
              </Button>
            ) : null}
            {toolbarEnd}
            {enableColumnVisibility && hideableColumns.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="hidden h-8 text-xs md:inline-flex">
                    <Columns3 className="size-3.5" />
                    Columns
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel className="text-xs">Toggle columns</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {hideableColumns.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) => column.toggleVisibility(Boolean(checked))}
                      className="text-xs"
                    >
                      {String(column.columnDef.header)}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Body: Error / Loading / Empty / Table + Mobile Cards */}
      {isError ? (
        <div
          className={cn(
            fillViewport ? 'flex min-h-0 flex-1 items-center justify-center p-4' : undefined,
          )}
        >
          <div className="flex w-full max-w-md flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
            <AlertCircle className="size-8 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Unable to load data</p>
              <p className="max-w-md text-xs text-muted-foreground">
                {error?.message ?? 'The data request failed.'}
              </p>
            </div>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            ) : null}
          </div>
        </div>
      ) : isLoading ? (
        <div className={cn('space-y-2.5', fillViewport && 'min-h-0 flex-1 overflow-y-auto p-3 sm:p-4')}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5"
            >
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="hidden h-4 w-32 sm:block" />
              <Skeleton className="ml-auto h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={cn(fillViewport && 'flex min-h-0 flex-1 items-center justify-center p-4')}>
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            body={emptyDescription}
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  <RotateCcw className="size-3.5" />
                  Reset filters
                </Button>
              ) : (
                emptyAction
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Mobile Sort Selector (< md) */}
          {sortableColumns.length > 0 ? (
            <div className={cn('flex items-center gap-2 md:hidden', fillViewport && 'px-3 pt-2.5')}>
              <Select
                aria-label="Sort records"
                value={activeSort ? `${activeSort.id}:${activeSort.desc ? 'desc' : 'asc'}` : ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setSorting([]);
                    return;
                  }
                  const [id, dir] = val.split(':');
                  setSorting([{ id, desc: dir === 'desc' }]);
                }}
                className="h-8 w-full text-xs"
              >
                <option value="">Sort by: Default</option>
                {sortableColumns.map((col) => {
                  const label = String(col.columnDef.header);
                  return [
                    <option key={`${col.id}:asc`} value={`${col.id}:asc`}>
                      Sort: {label} (A → Z)
                    </option>,
                    <option key={`${col.id}:desc`} value={`${col.id}:desc`}>
                      Sort: {label} (Z → A)
                    </option>,
                  ];
                })}
              </Select>
            </div>
          ) : null}

          {/* Mobile Card List (< md) */}
          <div className={cn('space-y-2.5 md:hidden', fillViewport && 'px-3 py-2.5')}>
            {rows.map((row) => {
              if (row.getIsGrouped()) {
                const meta = resolveGroupMeta(row);
                const isRowExpanded = row.getIsExpanded();
                return (
                  <button
                    key={row.id}
                    type="button"
                    aria-expanded={isRowExpanded}
                    onClick={row.getToggleExpandedHandler()}
                    style={row.depth > 0 ? { marginLeft: `${Math.min(row.depth, 4) * 12}px` } : undefined}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg border border-border/75 bg-muted/45 px-3 py-2.5 text-left transition-colors hover:bg-muted/65',
                      isRowExpanded ? 'border-l-2 border-l-primary/60' : undefined,
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="grid size-5 shrink-0 place-items-center rounded border border-border/70 bg-background text-muted-foreground">
                        {isRowExpanded ? (
                          <ChevronDown className="size-3.5" />
                        ) : (
                          <ChevronRight className="size-3.5" />
                        )}
                      </span>
                      <span className="min-w-0 truncate text-xs font-semibold text-foreground">
                        {meta.dimension ? (
                          <span className="mr-1.5 font-normal text-muted-foreground">
                            {meta.dimension}:
                          </span>
                        ) : null}
                        {meta.value}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px] font-medium tabular text-muted-foreground">
                      {meta.count} {meta.count === 1 ? 'item' : 'items'}
                    </span>
                  </button>
                );
              }
              return renderMobileCard(row, onRowClick, floatingActions);
            })}
          </div>

          {/* Desktop Data Table (>= md) */}
          <div
            className={cn(
              fillViewport
                ? 'hidden md:flex md:min-h-0 md:flex-1 md:flex-col'
                : 'hidden rounded-lg border border-border/70 md:block',
            )}
          >
            <div className={cn(fillViewport && 'min-h-0 flex-1 overflow-auto')}>
              <Table
                noWrapper={fillViewport}
                className={isGrouped ? 'min-w-[700px] table-fixed' : undefined}
              >
                {isGrouped ? (
                  <colgroup>
                    {visibleLeafColumns.map((col) => {
                      const width = getGroupedColumnWidth(col, floatingActions);
                      return <col key={col.id} style={width ? { width } : undefined} />;
                    })}
                  </colgroup>
                ) : null}
                <TableHeader
                  className={cn(
                    fillViewport &&
                      'sticky top-0 z-20 bg-card/95 backdrop-blur-xs shadow-[inset_0_-1px_0_0_var(--border)]',
                  )}
                >
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="hover:bg-transparent">
                    {headerGroup.headers.map((header) => {
                      if (floatingActions && header.column.id === 'actions') {
                        return <TableHead key={header.id} className="w-0 p-0" aria-hidden="true" />;
                      }
                      const canSort = header.column.getCanSort();
                      const sortState = header.column.getIsSorted();
                      return (
                        <TableHead key={header.id}>
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="inline-flex max-w-full items-center gap-1 hover:text-foreground"
                            >
                              <span className="truncate">
                                {flexRender(header.column.columnDef.header, header.getContext())}
                              </span>
                              {sortState === 'asc' ? (
                                <ArrowUp className="size-3 shrink-0 text-primary" />
                              ) : sortState === 'desc' ? (
                                <ArrowDown className="size-3 shrink-0 text-primary" />
                              ) : (
                                <ArrowUpDown className="size-3 shrink-0 opacity-50" />
                              )}
                            </button>
                          ) : (
                            flexRender(header.column.columnDef.header, header.getContext())
                          )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((row, rowIndex) => {
                  const isLastRow = rowIndex === rows.length - 1;
                  if (row.getIsGrouped()) {
                    const meta = resolveGroupMeta(row);
                    const isRowExpanded = row.getIsExpanded();
                    return (
                      <TableRow
                        key={row.id}
                        className={cn(
                          'bg-muted/40 hover:bg-muted/60',
                          isRowExpanded ? 'border-l-2 border-l-primary/60' : undefined,
                        )}
                      >
                        <TableCell colSpan={Math.max(1, visibleLeafColumns.length)} className="p-0">
                          <button
                            type="button"
                            aria-expanded={isRowExpanded}
                            onClick={row.getToggleExpandedHandler()}
                            style={row.depth > 0 ? { paddingLeft: `${row.depth * 16 + 14}px` } : undefined}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="grid size-5 shrink-0 place-items-center rounded border border-border/70 bg-background text-muted-foreground">
                                {isRowExpanded ? (
                                  <ChevronDown className="size-3.5" />
                                ) : (
                                  <ChevronRight className="size-3.5" />
                                )}
                              </span>
                              {meta.dimension ? (
                                <span className="shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                  {meta.dimension}
                                </span>
                              ) : null}
                              <span className="truncate text-xs font-semibold text-foreground">
                                {meta.value}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-full border border-border/60 bg-background px-2.5 py-0.5 text-[11px] font-medium tabular text-muted-foreground">
                              {meta.count} {meta.count === 1 ? 'item' : 'items'}
                            </span>
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  }

                  return (
                    <TableRow
                      key={row.id}
                      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                      className={cn(
                        floatingActions ? 'group/row' : undefined,
                        onRowClick ? 'cursor-pointer' : undefined,
                      )}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const cellContent = cell.getIsAggregated()
                          ? flexRender(
                              cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
                              cell.getContext(),
                            )
                          : cell.getIsPlaceholder()
                            ? null
                            : flexRender(cell.column.columnDef.cell, cell.getContext());

                        if (floatingActions && cell.column.id === 'actions') {
                          return (
                            <TableCell
                              key={cell.id}
                              className={cn(
                                'sticky right-0 z-10 w-0 p-0 group-hover/row:z-[15] group-focus-within/row:z-[15]',
                                isLastRow ? 'align-top' : 'align-bottom',
                              )}
                            >
                              <div className="relative h-0 w-0">
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className={cn(
                                    'pointer-events-none absolute right-3 hidden items-center gap-0.5 whitespace-nowrap rounded-lg border border-border/80 bg-popover/95 px-1.5 py-0.5 shadow-md backdrop-blur-sm transition-all duration-150',
                                    isLastRow ? '-bottom-1.5 origin-bottom-right' : '-top-1.5 origin-top-right',
                                    'scale-95 opacity-0 group-hover/row:pointer-events-auto group-hover/row:scale-100 group-hover/row:opacity-100',
                                    'group-focus-within/row:pointer-events-auto group-focus-within/row:scale-100 group-focus-within/row:opacity-100',
                                    'has-[button,a,[role="button"]]:flex',
                                  )}
                                >
                                  {cellContent}
                                </div>
                              </div>
                            </TableCell>
                          );
                        }

                        return (
                          <TableCell
                            key={cell.id}
                            className={
                              isGrouped && cell.column.id !== 'actions' ? 'break-words' : undefined
                            }
                          >
                            {cellContent}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })}
              </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}

      {/* Pagination Bar: Page Size Selector (max 100) + Info + Adaptive Page Controls */}
      {!isLoading && !isError && totalCount > 0 ? (
        <div
          className={cn(
            'flex flex-col gap-3 border-t border-border/60 sm:flex-row sm:items-center sm:justify-between',
            fillViewport ? 'shrink-0 bg-card/60 px-3 py-2 sm:px-4' : 'pt-3',
          )}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Rows per page</span>
            <Select
              aria-label="Rows per page"
              value={String(currentPageSize)}
              disabled={isServerPaged && !pagination?.onPageSizeChange}
              onChange={(e) => changePageSize(Number(e.target.value))}
              className="h-8 w-20 text-xs"
            >
              {sanitizedSizeOptions.map((size) => (
                <option key={size} value={String(size)}>
                  {size}
                </option>
              ))}
            </Select>
            <span className="tabular">
              {rangeStart}–{rangeEnd} of {totalCount}
            </span>
          </div>

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={currentPage <= 1}
                onClick={() => goToPage(1)}
                aria-label="First page"
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-3.5" />
              </Button>

              {buildPageWindow(currentPage, totalPages).map((item) =>
                typeof item === 'number' ? (
                  <Button
                    key={item}
                    variant={item === currentPage ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => goToPage(item)}
                    className="h-8 min-w-8 px-2 text-xs tabular"
                  >
                    {item}
                  </Button>
                ) : (
                  <span key={item} className="px-1.5 text-xs text-muted-foreground">
                    …
                  </span>
                ),
              )}

              <Button
                variant="outline"
                size="icon-sm"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(totalPages)}
                aria-label="Last page"
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
