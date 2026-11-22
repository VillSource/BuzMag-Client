import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { FileText } from 'lucide-react';
import { getDocumentTypesQueryOptions } from '@/core/api/generated/hooks/documentTypes/useGetDocumentTypes';
import type { DocumentTypeResponse } from '@/core/api/generated/types/DocumentTypeResponse';
import { Badge } from '@/core/components/ui/badge';
import { DataGrid, type DataGridFilter } from '@/core/components/ui/data-grid';
import { WorkspaceTableShell } from '@/core/components/ui/page-kit';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { OrgHeaderMeta } from '@/modules/organization/components/org-crud-ui';
import { OrgCopyLinkButton } from '@/modules/organization/components/org-form-helpers';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import { scopedQueryOptions } from '@/modules/organization/hooks/use-org-query';

const EMPTY_DOCS: DocumentTypeResponse[] = [];

export default function DocumentTypesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const {
    scope,
    copyDeepLink,
    applyFilterPatch,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });

  const moduleFilter = search.module ?? '';

  const catalogQuery = useQuery(
    scopedQueryOptions(scope, getDocumentTypesQueryOptions()),
  );

  const query = useQuery(
    scopedQueryOptions(
      scope,
      getDocumentTypesQueryOptions({
        query: {
          Keyword: (search.q ?? '').trim() || undefined,
          Module: moduleFilter || undefined,
        },
      }),
    ),
  );

  const items = query.data ?? EMPTY_DOCS;

  const modules = useMemo(() => {
    const source = catalogQuery.data ?? items;
    const set = new Set<string>();
    for (const item of source) {
      if (item.module) set.add(item.module);
    }
    return Array.from(set).sort();
  }, [catalogQuery.data, items]);

  const columns = useMemo<ColumnDef<DocumentTypeResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Document Type',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <FileText className="size-3.5" />
            </span>
            <span className="font-medium text-foreground">{row.original.name}</span>
          </div>
        ),
      },
      {
        accessorKey: 'module',
        header: 'Module',
        cell: ({ row }) => (
          <Badge variant="outline" className="font-normal">
            {row.original.module}
          </Badge>
        ),
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.description || '—'}
          </span>
        ),
      },
    ],
    [],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'module',
        label: 'modules',
        value: moduleFilter,
        onChange: (val) => applyFilterPatch({ module: val || undefined }),
        options: modules.map((mod) => ({ label: mod, value: mod })),
      },
    ],
    [moduleFilter, modules, applyFilterPatch],
  );

  return (
    <WorkspaceTableShell
      meta={<OrgHeaderMeta countLabel={`${String(items.length)} document types`} />}
      actions={<OrgCopyLinkButton onClick={copyDeepLink} />}
    >
      <DataGrid
        fillViewport
        data={items}
        columns={columns}
        search={{
          value: keyword,
          onChange: setKeyword,
          placeholder: 'Search code or name…',
        }}
        filters={tableFilters}
        defaultPageSize={15}
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error as Error | null}
        onRetry={() => void query.refetch()}
        emptyIcon="FileText"
        emptyTitle="No document types found"
        emptyDescription="No document types matched the current filter."
        getRowId={(row) => row.code}
      />
    </WorkspaceTableShell>
  );
}
