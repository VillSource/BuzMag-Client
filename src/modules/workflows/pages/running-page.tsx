import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  RefreshCw,
  Square,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { clampGridPageSize, DataGrid, type DataGridFilter } from '@/core/components/ui/data-grid';
import {
  MetricCard,
  PageHeader,
  PageShell,
  StatusPill,
  WorkspaceTableShell,
} from '@/core/components/ui/page-kit';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatDate, formatTime } from '@/core/utils/format';
import {
  cancelWorkflowInstanceMutationOptions,
  deleteWorkflowInstanceMutationOptions,
  workflowDefinitionsListQueryOptions,
  workflowInstancesListQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { InstanceExecutionViewer } from '@/modules/workflows/components/instance-execution-viewer';
import { WorkflowConfirmDialog } from '@/modules/workflows/components/workflow-confirm-dialog';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowModulePage,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import { useWorkflowsStore } from '@/modules/workflows/stores/use-workflows-store';
import type { WorkflowInstanceSummary } from '@/modules/workflows/types/elsa.types';
import { computeDurationBetween, formatDurationMs } from '@/modules/workflows/utils/flowchart-mapper';

const EMPTY_INSTANCES: WorkflowInstanceSummary[] = [];

export default function WorkflowRunningPage(props: WorkspacePageProps) {
  const { search, routeParams } = props;
  const navigate = useNavigate();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);
  const showListStats = useWorkflowsStore((state) => state.showListStats);
  const toggleListStats = useWorkflowsStore((state) => state.toggleListStats);

  const {
    scope,
    eyebrow,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    keyword,
    setKeyword,
  } = useWorkflowModulePage({ ...props, defaultPageSize: 15 });

  const statusFilter = search.status ?? '';
  const subStatusFilter = search.subStatus ?? '';
  const definitionFilter = search.definitionId ?? '';
  const [deleteTarget, setDeleteTarget] = useState<WorkflowInstanceSummary | null>(null);

  const directInstanceId = routeParams?.instanceId;
  const inspectId = directInstanceId || search.inspectId || '';

  const openInstanceDetail = (instanceId: string) => {
    void navigate({
      to: '/workflows/running/$instanceId',
      params: { instanceId },
    });
  };

  const listQuery = useQuery(
    scopedWorkflowQueryOptions(
      scope,
      workflowInstancesListQueryOptions({
        pageNumber,
        pageSize: clampGridPageSize(pageSize),
        searchTerm: (search.q ?? '').trim() || undefined,
        status: statusFilter || undefined,
        subStatus: subStatusFilter || undefined,
        definitionId: definitionFilter || undefined,
      }),
    ),
  );

  const definitionsQuery = useQuery(
    scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionsListQueryOptions({ pageNumber: 1, pageSize: 100, versionOptions: 'Latest' }),
    ),
  );

  const definitionNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const def of definitionsQuery.data?.items ?? []) {
      if (def.definitionId) {
        map.set(def.definitionId, def.name || def.definitionId);
      }
    }
    return map;
  }, [definitionsQuery.data]);

  const cancelMut = useMutation({
    ...cancelWorkflowInstanceMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow instance cancelled');
      void invalidate('/api/v1/elsa/workflow-instances');
    },
    onError: (err) => toast.error('Cancel failed', { description: err.message }),
  });

  const deleteMut = useMutation({
    ...deleteWorkflowInstanceMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow instance deleted');
      if (deleteTarget?.id === inspectId) {
        if (directInstanceId) {
          void navigate({
            to: '/$moduleId/$menuId',
            params: { moduleId: 'workflows', menuId: 'running' },
          });
        } else {
          updateSearch({ inspectId: undefined }, true);
        }
      }
      setDeleteTarget(null);
      void invalidate('/api/v1/elsa/workflow-instances');
    },
    onError: (err) => toast.error('Delete failed', { description: err.message }),
  });

  const items = listQuery.data?.items ?? EMPTY_INSTANCES;
  const totalCount = Number(listQuery.data?.totalCount ?? items.length);
  const totalPages = Math.max(1, Math.ceil(totalCount / clampGridPageSize(pageSize)));

  const executingCount = useMemo(
    () => items.filter((i) => i.subStatus === 'Executing' || i.status === 'Running').length,
    [items],
  );
  const suspendedCount = useMemo(
    () => items.filter((i) => i.subStatus === 'Suspended').length,
    [items],
  );
  const faultedCount = useMemo(
    () => items.filter((i) => i.subStatus === 'Faulted' || Number(i.incidentCount ?? 0) > 0).length,
    [items],
  );
  const finishedCount = useMemo(
    () => items.filter((i) => i.subStatus === 'Finished').length,
    [items],
  );

  const columns = useMemo<ColumnDef<WorkflowInstanceSummary, unknown>[]>(
    () => [
      {
        id: 'instance',
        header: 'Instance',
        accessorFn: (row) => row.name ?? row.id ?? '',
        cell: ({ row }) => {
          const item = row.original;
          const resolvedDefName = item.definitionId
            ? definitionNameMap.get(item.definitionId) ?? item.definitionId
            : 'Workflow';
          return (
            <div className="min-w-0 py-0.5">
              <div className="flex items-center gap-2">
                <span className="truncate font-medium text-foreground">
                  {item.name || resolvedDefName}
                </span>
                <Badge variant="outline" className="px-1.5 py-0 font-mono text-[10px] tabular">
                  v{item.version ?? 1}
                </Badge>
              </div>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {item.id}
                {item.correlationId ? ` · corr: ${item.correlationId}` : ''}
              </p>
            </div>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => row.subStatus ?? row.status ?? '',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <StatusPill status={row.original.subStatus ?? row.original.status ?? 'Pending'} />
          </div>
        ),
      },
      {
        id: 'incidents',
        header: 'Incidents',
        accessorFn: (row) => Number(row.incidentCount ?? 0),
        cell: ({ row }) => {
          const count = Number(row.original.incidentCount ?? 0);
          return count > 0 ? (
            <Badge variant="destructive" className="gap-1 tabular">
              <AlertTriangle className="size-3" />
              {count}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground tabular">0</span>
          );
        },
      },
      {
        id: 'duration',
        header: 'Duration',
        accessorFn: (row) => computeDurationBetween(row.createdAt, row.finishedAt) ?? 0,
        cell: ({ row }) => {
          const ms = computeDurationBetween(row.original.createdAt, row.original.finishedAt);
          return <span className="font-mono text-xs text-foreground tabular">{formatDurationMs(ms)}</span>;
        },
      },
      {
        id: 'createdAt',
        header: 'Started',
        accessorFn: (row) => row.createdAt ?? '',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular">
            {row.original.createdAt
              ? `${formatDate(row.original.createdAt, language)} ${formatTime(row.original.createdAt, language)}`
              : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => {
          const item = row.original;
          const id = item.id ?? '';
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                size="icon-sm"
                variant="ghost"
                title="Inspect Node Execution"
                onClick={() => openInstanceDetail(id)}
              >
                <Eye className="size-3.5" />
              </Button>
              <Can I="update" a="Workflow">
                {item.status === 'Running' ? (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    title="Cancel Instance"
                    disabled={cancelMut.isPending}
                    onClick={() => cancelMut.mutate(id)}
                  >
                    <Square className="size-3.5 text-warning" />
                  </Button>
                ) : null}
              </Can>
              <Can I="delete" a="Workflow">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  title="Delete Instance"
                  onClick={() => setDeleteTarget(item)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </Can>
            </div>
          );
        },
      },
    ],
    [definitionNameMap, language, cancelMut, updateSearch],
  );

  const filters = useMemo<DataGridFilter[]>(
    () => [
      {
        type: 'select',
        id: 'status',
        label: 'Status',
        value: statusFilter,
        allLabel: 'All statuses',
        options: [
          { label: 'Running', value: 'Running' },
          { label: 'Finished', value: 'Finished' },
        ],
        onChange: (value) => applyFilterPatch({ status: value || undefined }),
      },
      {
        type: 'select',
        id: 'subStatus',
        label: 'Sub-Status',
        value: subStatusFilter,
        allLabel: 'All sub-statuses',
        options: [
          { label: 'Executing', value: 'Executing' },
          { label: 'Suspended', value: 'Suspended' },
          { label: 'Finished', value: 'Finished' },
          { label: 'Faulted', value: 'Faulted' },
          { label: 'Cancelled', value: 'Cancelled' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Interrupted', value: 'Interrupted' },
        ],
        onChange: (value) => applyFilterPatch({ subStatus: value || undefined }),
      },
      {
        type: 'select',
        id: 'definitionId',
        label: 'Workflow Definition',
        value: definitionFilter,
        allLabel: 'All definitions',
        options: (definitionsQuery.data?.items ?? [])
          .filter((d) => Boolean(d.definitionId))
          .map((d) => ({
            label: d.name || d.definitionId || '',
            value: d.definitionId || '',
          })),
        onChange: (value) => applyFilterPatch({ definitionId: value || undefined }),
      },
    ],
    [statusFilter, subStatusFilter, definitionFilter, definitionsQuery.data, applyFilterPatch],
  );

  // Full-page instance inspection route (/workflows/running/$instanceId)
  if (directInstanceId) {
    return (
      <PageShell className="min-w-0 lg:h-full lg:min-h-0">
        <PageHeader
          eyebrow={eyebrow}
          title="Workflow Instance Execution"
          description="Live execution state, per-node timing, journal logs, and runtime variables."
          actions={
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void navigate({
                  to: '/$moduleId/$menuId',
                  params: { moduleId: 'workflows', menuId: 'running' },
                })
              }
            >
              <ArrowLeft className="size-3.5" />
              All Instances
            </Button>
          }
        />
        <div className="min-h-0 min-w-0 flex-1">
          <InstanceExecutionViewer instanceId={directInstanceId} />
        </div>
      </PageShell>
    );
  }

  return (
    <WorkspaceTableShell
      meta={
        <Badge variant="outline" className="font-mono text-[11px] tabular">
          {totalCount} instances
        </Badge>
      }
      actions={
        <>
          <Button variant="outline" size="sm" onClick={toggleListStats}>
            <BarChart3 className="size-3.5" />
            {showListStats ? 'Hide stats' : 'Show stats'}
            {showListStats ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </Button>
          <Button variant="outline" size="sm" onClick={copyDeepLink}>
            <Copy className="size-3.5" />
            Copy link
          </Button>
          <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
        </>
      }
      summary={
        showListStats ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <MetricCard
              label="Active / Running (Page)"
              value={String(executingCount)}
              footnote="In-flight instances"
              icon="CirclePlay"
              tone="primary"
            />
            <MetricCard
              label="Suspended (Page)"
              value={String(suspendedCount)}
              footnote="Waiting on bookmarks"
              icon="Bookmark"
              tone="warning"
            />
            <MetricCard
              label="Faulted / Incidents"
              value={String(faultedCount)}
              footnote="Requires attention"
              icon="TriangleAlert"
              tone="warning"
            />
            <MetricCard
              label="Finished (Page)"
              value={String(finishedCount)}
              footnote="Completed runs"
              icon="CheckCircle2"
              tone="success"
            />
          </div>
        ) : null
      }
    >
      <DataGrid
        fillViewport
        data={items}
        columns={columns}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error}
        onRetry={() => void listQuery.refetch()}
        getRowId={(row) => row.id ?? ''}
        onRowClick={(row) => {
          if (row.id) openInstanceDetail(row.id);
        }}
        search={{
          value: keyword,
          onChange: setKeyword,
          filterLocally: false,
          placeholder: 'Search instance ID, name or correlation ID...',
        }}
        filters={filters}
        pagination={{
          pageNumber,
          pageSize,
          totalCount,
          totalPages,
          onPageChange: setPageNumber,
          onPageSizeChange: setPageSize,
        }}
        emptyIcon="CirclePlay"
        emptyTitle="No workflow instances found"
        emptyDescription="Execute or dispatch a published workflow definition to monitor live runs here."
      />

      {/* Instance Execution Graph & Node Telemetry Drawer (?inspectId=) */}
      <Sheet
        open={Boolean(search.inspectId)}
        onOpenChange={(open) => {
          if (!open) updateSearch({ inspectId: undefined }, true);
        }}
      >
        <SheetContent side="right" className="w-full max-w-[96vw] sm:max-w-[1220px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Workflow Instance Execution</SheetTitle>
            <SheetDescription>Inspect per-node execution status and timing.</SheetDescription>
          </SheetHeader>
          {search.inspectId ? (
            <div className="h-[calc(100dvh-3.5rem)] pt-2">
              <InstanceExecutionViewer
                instanceId={search.inspectId}
                onClose={() => updateSearch({ inspectId: undefined }, true)}
              />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <WorkflowConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Workflow Instance"
        description={`Delete instance "${deleteTarget?.name || deleteTarget?.id}" and its execution history?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget?.id) deleteMut.mutate(deleteTarget.id);
        }}
      />
    </WorkspaceTableShell>
  );
}
