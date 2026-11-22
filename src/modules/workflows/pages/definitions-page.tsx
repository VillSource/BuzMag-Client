import { prepareWorkflowImportPayload } from '@/modules/workflows/adapters/workflow-adapter';
import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GitBranch,
  HardDrive,
  History,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { clampGridPageSize, DataGrid, type DataGridFilter } from '@/core/components/ui/data-grid';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
import {
  InfoRow,
  MetricCard,
  StatusPill,
  WorkspaceTableShell,
} from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { Textarea } from '@/core/components/ui/textarea';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatDate } from '@/core/utils/format';
import {
  activityDescriptorsQueryOptions,
  definitionLabelsQueryOptions,
  deleteWorkflowDefinitionMutationOptions,
  deleteWorkflowVersionMutationOptions,
  exportWorkflowDefinitionJson,
  importWorkflowDefinitionMutationOptions,
  publishWorkflowDefinitionMutationOptions,
  reloadWorkflowDefinitionsMutationOptions,
  retractWorkflowDefinitionMutationOptions,
  revertWorkflowVersionMutationOptions,
  workflowDefinitionByDefinitionIdQueryOptions,
  workflowDefinitionConsumersQueryOptions,
  workflowDefinitionsListQueryOptions,
  workflowDefinitionVersionsQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { CreateWorkflowDialog } from '@/modules/workflows/components/create-workflow-dialog';
import { WorkflowConfirmDialog } from '@/modules/workflows/components/workflow-confirm-dialog';
import { WorkflowExecuteDialog } from '@/modules/workflows/components/workflow-execute-dialog';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowModulePage,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import { useWorkflowsStore } from '@/modules/workflows/stores/use-workflows-store';
import type {
  ElsaWorkflowKind,
  InputDefinition,
  LinkedWorkflowDefinitionSummary,
  OutputDefinition,
  WorkflowExecutionVersionOption,
} from '@/modules/workflows/types/elsa.types';
import {
  createEmptyDraftState,
  detectWorkflowKindFromModel,
  getWorkflowKindMeta,
  normalizeInputDefinitions,
  normalizeOutputDefinitions,
} from '@/modules/workflows/utils/flowchart-mapper';
import { resolveTypeLabel } from '@/modules/workflows/utils/workflow-io-helpers';
import {
  deleteWorkflowLocalDraft,
  deleteWorkflowLocalDraftsForWorkflow,
  listWorkflowLocalDrafts,
  saveWorkflowLocalDraft,
  workflowLocalDraftEntryQueryKey,
  workflowLocalDraftsQueryKey,
  type WorkflowLocalDraftRecord,
} from '@/modules/workflows/utils/workflow-local-drafts';

const EMPTY_ITEMS: LinkedWorkflowDefinitionSummary[] = [];
const EMPTY_LOCAL_DRAFTS: WorkflowLocalDraftRecord[] = [];

export default function WorkflowDefinitionsPage(props: WorkspacePageProps) {
  const { search } = props;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);

  const showListStats = useWorkflowsStore((state) => state.showListStats);
  const toggleListStats = useWorkflowsStore((state) => state.toggleListStats);

  const {
    scope,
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
  const isPublishedFilter =
    statusFilter === 'published' ? true : statusFilter === 'draft' ? false : undefined;

  const [deleteTarget, setDeleteTarget] = useState<LinkedWorkflowDefinitionSummary | null>(null);
  const [deleteVersionTarget, setDeleteVersionTarget] = useState<{
    definitionId: string;
    version: number;
  } | null>(null);
  const [runTarget, setRunTarget] = useState<{
    definitionId: string;
    name: string;
    inputs?: InputDefinition[];
    outputs?: OutputDefinition[];
    defaultVersionOptions?: WorkflowExecutionVersionOption;
  } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const listQuery = useQuery(
    scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionsListQueryOptions({
        pageNumber,
        pageSize: clampGridPageSize(pageSize),
        searchTerm: (search.q ?? '').trim() || undefined,
        isPublished: isPublishedFilter,
        versionOptions: 'Latest',
      }),
    ),
  );

  const activitiesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, activityDescriptorsQueryOptions()),
  );

  const localDraftsQuery = useQuery({
    queryKey: workflowLocalDraftsQueryKey(scope),
    queryFn: () => listWorkflowLocalDrafts(scope),
    staleTime: 0,
  });

  const localDrafts = localDraftsQuery.data ?? EMPTY_LOCAL_DRAFTS;
  const localDraftsByWorkflowKey = useMemo(() => {
    const map = new Map<string, WorkflowLocalDraftRecord>();
    for (const draft of localDrafts) {
      map.set(draft.workflowKey, draft);
    }
    return map;
  }, [localDrafts]);

  const handleDiscardLocalDraft = async (record: WorkflowLocalDraftRecord) => {
    await deleteWorkflowLocalDraft(scope, record.draftKey);
    queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, record.draftKey), null);
    queryClient.setQueryData<WorkflowLocalDraftRecord[]>(
      workflowLocalDraftsQueryKey(scope),
      (prev) => (prev ? prev.filter((item) => item.draftKey !== record.draftKey) : prev),
    );
    await queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    toast.success('Discarded local draft', {
      description: record.name || (record.workflowKey === 'new' ? 'New Workflow' : record.workflowKey),
    });
  };

  const inspectDefId = search.inspectId ?? '';
  const detailQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByDefinitionIdQueryOptions(inspectDefId, 'Latest'),
    ),
    enabled: Boolean(inspectDefId),
  });

  const versionsQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowDefinitionVersionsQueryOptions(inspectDefId)),
    enabled: Boolean(inspectDefId),
  });

  const consumersQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowDefinitionConsumersQueryOptions(inspectDefId)),
    enabled: Boolean(inspectDefId),
  });

  const detailVersionId = detailQuery.data?.id ?? '';
  const defLabelsQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, definitionLabelsQueryOptions(detailVersionId)),
    enabled: Boolean(detailVersionId),
  });

  // Mutations
  const publishMut = useMutation({
    ...publishWorkflowDefinitionMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow published');
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Publish failed', { description: err.message }),
  });

  const retractMut = useMutation({
    ...retractWorkflowDefinitionMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow retracted to draft');
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Retract failed', { description: err.message }),
  });

  const deleteMut = useMutation({
    ...deleteWorkflowDefinitionMutationOptions(),
    onSuccess: async (_data, deletedDefId) => {
      const removedKeys = await deleteWorkflowLocalDraftsForWorkflow(scope, deletedDefId);
      for (const key of removedKeys) {
        queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, key), null);
      }
      if (removedKeys.length > 0) {
        const removedSet = new Set(removedKeys);
        queryClient.setQueryData<WorkflowLocalDraftRecord[]>(
          workflowLocalDraftsQueryKey(scope),
          (prev) => (prev ? prev.filter((item) => !removedSet.has(item.draftKey)) : prev),
        );
        await queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
      }
      toast.success('Workflow definition deleted');
      if (deleteTarget?.definitionId === inspectDefId) {
        updateSearch({ inspectId: undefined }, true);
      }
      setDeleteTarget(null);
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Delete failed', { description: err.message }),
  });

  const revertMut = useMutation({
    ...revertWorkflowVersionMutationOptions(),
    onSuccess: () => {
      toast.success('Reverted workflow version');
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Revert failed', { description: err.message }),
  });

  const deleteVersionMut = useMutation({
    ...deleteWorkflowVersionMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow version deleted');
      setDeleteVersionTarget(null);
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Delete version failed', { description: err.message }),
  });

  const reloadMut = useMutation({
    ...reloadWorkflowDefinitionsMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow definitions reloaded');
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Reload failed', { description: err.message }),
  });

  const importMut = useMutation({
    ...importWorkflowDefinitionMutationOptions(),
    onSuccess: (imported) => {
      toast.success('Workflow imported', {
        description: imported?.name || imported?.definitionId || undefined,
      });
      setImportOpen(false);
      setImportJson('');
      void invalidate('/api/v1/elsa/workflow-definitions');
    },
    onError: (err) => toast.error('Import failed', { description: err.message }),
  });

  const items = listQuery.data?.items ?? EMPTY_ITEMS;
  const totalCount = Number(listQuery.data?.totalCount ?? items.length);
  const totalPages = Math.max(1, Math.ceil(totalCount / clampGridPageSize(pageSize)));

  const publishedCount = useMemo(() => items.filter((d) => d.isPublished).length, [items]);
  const draftCount = useMemo(() => items.filter((d) => !d.isPublished).length, [items]);
  const activityCount = (activitiesQuery.data?.items ?? []).filter(
    (a) => a.isBrowsable !== false,
  ).length;

  const openEditor = (workflowId: string, version?: number, kind?: ElsaWorkflowKind) => {
    void navigate({
      to: '/workflows/defindation/$workflowId/edit',
      params: { workflowId },
      ...(version || kind
        ? {
            search: {
              ...(version ? { version: `v${version}` } : {}),
              ...(kind ? { kind } : {}),
            },
          }
        : {}),
    });
  };

  const handleCreateNewConfirm = async ({
    name,
    description,
    workflowKind,
  }: {
    name: string;
    description: string;
    workflowKind: ElsaWorkflowKind;
  }) => {
    setCreatingNew(true);
    try {
      const draft = createEmptyDraftState('new', { workflowKind, name, description });
      const record: WorkflowLocalDraftRecord = {
        draftKey: 'new',
        workflowKey: 'new',
        definitionId: draft.definitionId,
        name: draft.name,
        workflowKind,
        baseVersion: 1,
        baseVersionId: '',
        baseUpdatedAt: null,
        acknowledgedServerVersionId: null,
        savedAt: new Date().toISOString(),
        nodeCount: workflowKind === 'statemachine' ? draft.states.length : draft.activities.length,
        draft,
      };
      await saveWorkflowLocalDraft(scope, record);
      await queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
      setCreateOpen(false);
      openEditor('new', undefined, workflowKind);
    } finally {
      setCreatingNew(false);
    }
  };

  const handleExport = async (row: LinkedWorkflowDefinitionSummary) => {
    if (!row.definitionId) return;
    try {
      const payload = await exportWorkflowDefinitionJson(row.definitionId);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(row.name || row.definitionId).replace(/\s+/g, '-').toLowerCase()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Exported workflow JSON');
    } catch (err) {
      toast.error('Export failed', {
        description: err instanceof Error ? err.message : 'Unable to export definition',
      });
    }
  };

  const handleImportSubmit = () => {
    setImportError(null);
    try {
      importMut.mutate(prepareWorkflowImportPayload(importJson));
    } catch {
      setImportError('Please provide valid JSON matching Elsa WorkflowDefinitionModel.');
    }
  };

  const columns = useMemo<ColumnDef<LinkedWorkflowDefinitionSummary, unknown>[]>(
    () => [
      {
        id: 'name',
        header: 'Workflow Definition',
        accessorFn: (row) => row.name ?? row.definitionId ?? '',
        cell: ({ row }) => {
          const item = row.original;
          const localDraft = item.definitionId
            ? localDraftsByWorkflowKey.get(item.definitionId)
            : undefined;
          return (
            <div className="min-w-0 py-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium text-foreground">
                  {item.name || 'Untitled Workflow'}
                </span>
                {localDraft ? (
                  <Badge
                    variant="outline"
                    className="border-warning/40 bg-warning/10 px-1.5 py-0 text-[9px] text-warning"
                    title={`Unsaved local draft saved ${formatDate(localDraft.savedAt, language)}`}
                  >
                    Local draft
                  </Badge>
                ) : null}
                {item.isReadonly ? (
                  <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                    Readonly
                  </Badge>
                ) : null}
              </div>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {item.definitionId}
                {item.description ? ` · ${item.description}` : ''}
              </p>
            </div>
          );
        },
      },
      {
        id: 'version',
        header: 'Version',
        accessorFn: (row) => Number(row.version ?? 1),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-[11px] tabular">
            v{row.original.version ?? 1}
          </Badge>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => (row.isPublished ? 'Published' : 'Draft'),
        cell: ({ row }) => (
          <StatusPill status={row.original.isPublished ? 'Active' : 'Draft'} />
        ),
      },
      {
        id: 'provider',
        header: 'Source',
        accessorFn: (row) => row.providerName ?? row.materializerName ?? 'JSON',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.providerName || row.original.materializerName || 'Database'}
          </span>
        ),
      },
      {
        id: 'createdAt',
        header: 'Created',
        accessorFn: (row) => row.createdAt ?? '',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular">
            {row.original.createdAt ? formatDate(row.original.createdAt, language) : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => {
          const item = row.original;
          const defId = item.definitionId ?? '';
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                size="icon-sm"
                variant="ghost"
                title="Edit in Studio"
                onClick={() => openEditor(defId)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Can I="execute" a="Workflow">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  title="Execute / Dispatch"
                  onClick={() =>
                    setRunTarget({
                      definitionId: defId,
                      name: item.name || defId,
                      defaultVersionOptions: item.isPublished ? 'Published' : 'LatestOrPublished',
                    })
                  }
                >
                  <Play className="size-3.5 text-success" />
                </Button>
              </Can>
              <Can I="update" a="Workflow">
                {item.isPublished ? (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    title="Retract to Draft"
                    disabled={retractMut.isPending}
                    onClick={() => retractMut.mutate(defId)}
                  >
                    <Undo2 className="size-3.5" />
                  </Button>
                ) : (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    title="Publish"
                    disabled={publishMut.isPending}
                    onClick={() => publishMut.mutate(defId)}
                  >
                    <Rocket className="size-3.5 text-primary" />
                  </Button>
                )}
              </Can>
              <Button
                size="icon-sm"
                variant="ghost"
                title="Export JSON"
                onClick={() => void handleExport(item)}
              >
                <Download className="size-3.5" />
              </Button>
              <Can I="delete" a="Workflow">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  title="Delete"
                  disabled={item.isReadonly}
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
    [language, publishMut, retractMut, localDraftsByWorkflowKey],
  );

  const filters = useMemo<DataGridFilter[]>(
    () => [
      {
        type: 'select',
        id: 'status',
        label: 'Publish State',
        value: statusFilter,
        allLabel: 'All states',
        options: [
          { label: 'Published', value: 'published' },
          { label: 'Draft', value: 'draft' },
        ],
        onChange: (value) => applyFilterPatch({ status: value || undefined }),
      },
    ],
    [statusFilter, applyFilterPatch],
  );

  return (
    <WorkspaceTableShell
      meta={
        <Badge variant="outline" className="font-mono text-[11px] tabular">
          {totalCount} definitions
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
          <Can I="update" a="Workflow">
            <Button
              variant="outline"
              size="sm"
              disabled={reloadMut.isPending}
              onClick={() => reloadMut.mutate()}
            >
              <RefreshCw className="size-3.5" />
              Reload
            </Button>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="size-3.5" />
              Import JSON
            </Button>
          </Can>
          <Can I="create" a="Workflow">
            {localDrafts.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="definitions-local-drafts-trigger"
                  >
                    <HardDrive className="size-3.5 text-warning" />
                    Local Drafts ({localDrafts.length})
                    <ChevronDown className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
                  <DropdownMenuLabel className="text-xs">
                    Saved Local Workflow Drafts
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {localDrafts.map((record) => {
                    const title =
                      record.name ||
                      (record.workflowKey === 'new' ? 'New Workflow' : record.workflowKey);
                    const kindLabel = getWorkflowKindMeta(
                      record.workflowKind ?? record.draft?.workflowKind ?? 'flowchart',
                    ).shortLabel;
                    return (
                      <div key={record.draftKey} className="flex items-center gap-1 pr-1">
                        <DropdownMenuItem
                          className="min-w-0 flex-1 flex-col items-start gap-0.5"
                          onSelect={() => openEditor(record.workflowKey)}
                        >
                          <div className="flex w-full items-center justify-between gap-1.5">
                            <span className="truncate text-xs font-medium text-foreground">
                              {title}
                            </span>
                            <Badge variant="outline" className="shrink-0 px-1 py-0 text-[9px]">
                              {kindLabel}
                            </Badge>
                          </div>
                          <span className="w-full truncate font-mono text-[10px] text-muted-foreground">
                            {record.workflowKey === 'new'
                              ? 'Unsaved new workflow'
                              : `${record.workflowKey} · v${record.baseVersion}`}{' '}
                            · {record.nodeCount}{' '}
                            {(record.workflowKind ?? record.draft?.workflowKind) === 'statemachine'
                              ? 'states'
                              : 'nodes'}
                          </span>
                        </DropdownMenuItem>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-6 shrink-0 text-muted-foreground hover:text-destructive"
                          title="Discard local draft"
                          aria-label={`Discard local draft ${title}`}
                          onClick={() => void handleDiscardLocalDraft(record)}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" />
              New Workflow
            </Button>
          </Can>
        </>
      }
      summary={
        showListStats ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <MetricCard
              label="Total Definitions"
              value={String(totalCount)}
              footnote="Latest versions"
              icon="GitBranch"
              tone="primary"
            />
            <MetricCard
              label="Published (Page)"
              value={String(publishedCount)}
              footnote="Active & triggerable"
              icon="Rocket"
              tone="success"
            />
            <MetricCard
              label="Drafts (Page)"
              value={String(draftCount)}
              footnote="Unpublished edits"
              icon="Pencil"
              tone="warning"
            />
            <MetricCard
              label="Activity Catalog"
              value={String(activityCount)}
              footnote="Registered Elsa activities"
              icon="Workflow"
              tone="info"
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
        getRowId={(row) => row.definitionId ?? row.id ?? ''}
        onRowClick={(row) => {
          if (row.definitionId) updateSearch({ inspectId: row.definitionId }, false);
        }}
        search={{
          value: keyword,
          onChange: setKeyword,
          filterLocally: false,
          placeholder: 'Search workflow name or ID...',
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
        emptyIcon="GitBranch"
        emptyTitle="No workflow definitions found"
        emptyDescription="Create a Flowchart, Sequence, or State Machine workflow, or import an Elsa v3 JSON definition."
        emptyAction={
          <Can I="create" a="Workflow">
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" />
              New Workflow
            </Button>
          </Can>
        }
      />

      {/* Definition Inspect Drawer (?inspectId=) */}
      <Sheet
        open={Boolean(inspectDefId)}
        onOpenChange={(open) => {
          if (!open) updateSearch({ inspectId: undefined }, true);
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <GitBranch className="size-4 text-primary" />
              {detailQuery.data?.name || inspectDefId}
            </SheetTitle>
            <SheetDescription className="font-mono text-xs">{inspectDefId}</SheetDescription>
          </SheetHeader>

          <ScrollArea className="mt-4 h-[calc(100dvh-11rem)] pr-3">
            {detailQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-36 w-full rounded-xl" />
              </div>
            ) : detailQuery.data ? (
              <div className="space-y-5">
                <div className="rounded-xl border border-border/80 bg-muted/20 px-3.5">
                  <InfoRow
                    label="Status"
                    value={
                      <StatusPill status={detailQuery.data.isPublished ? 'Active' : 'Draft'} />
                    }
                  />
                  <InfoRow
                    label="Workflow Type"
                    value={
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {getWorkflowKindMeta(detectWorkflowKindFromModel(detailQuery.data)).label}
                      </Badge>
                    }
                  />
                  <InfoRow label="Latest Version" value={`v${detailQuery.data.version ?? 1}`} />
                  <InfoRow
                    label="Variables"
                    value={String(detailQuery.data.variables?.length ?? 0)}
                  />
                  <InfoRow
                    label="Inputs / Outputs"
                    value={`${detailQuery.data.inputs?.length ?? 0} in · ${detailQuery.data.outputs?.length ?? 0} out`}
                  />
                  <InfoRow
                    label="Activation Strategy"
                    value={String(
                      detailQuery.data.options?.activationStrategyType ?? 'AllowAlwaysStrategy',
                    )}
                  />
                  <InfoRow
                    label="Created"
                    value={
                      detailQuery.data.createdAt
                        ? formatDate(detailQuery.data.createdAt, language)
                        : '—'
                    }
                  />
                </div>

                {(defLabelsQuery.data?.length ?? 0) > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">Assigned Labels</p>
                    <div className="flex flex-wrap gap-1.5">
                      {defLabelsQuery.data?.map((lbl) => (
                        <Badge key={lbl.id} variant="outline">
                          {lbl.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {normalizeInputDefinitions(detailQuery.data.inputs).length > 0 ||
                normalizeOutputDefinitions(detailQuery.data.outputs).length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">Workflow Inputs &amp; Outputs</p>
                    <div className="flex flex-wrap gap-1.5">
                      {normalizeInputDefinitions(detailQuery.data.inputs).map((inp) => (
                        <Badge key={`in:${inp.name}`} variant="default" className="font-mono text-[10px]">
                          in: {inp.displayName || inp.name} ({resolveTypeLabel(inp.type)})
                        </Badge>
                      ))}
                      {normalizeOutputDefinitions(detailQuery.data.outputs).map((out) => (
                        <Badge key={`out:${out.name}`} variant="success" className="font-mono text-[10px]">
                          out: {out.displayName || out.name} ({resolveTypeLabel(out.type)})
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Version History */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <History className="size-3.5 text-primary" />
                    <p className="text-xs font-semibold text-foreground">Version History</p>
                  </div>
                  <div className="space-y-2">
                    {[...(versionsQuery.data?.items ?? [])]
                      .sort((a, b) => Number(b.version ?? 0) - Number(a.version ?? 0))
                      .map((ver) => {
                        const verNum = Number(ver.version ?? 1);
                        const allVersions = versionsQuery.data?.items ?? [];
                        return (
                          <div
                            key={ver.id ?? verNum}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-semibold tabular">
                                  v{verNum}
                                </span>
                                {ver.isPublished ? (
                                  <Badge variant="success" className="px-1.5 py-0 text-[9px]">
                                    Published
                                  </Badge>
                                ) : null}
                                {ver.isLatest ? (
                                  <Badge variant="info" className="px-1.5 py-0 text-[9px]">
                                    Latest
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {ver.createdAt ? formatDate(ver.createdAt, language) : '—'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                title={`Open v${verNum} in Studio`}
                                onClick={() =>
                                  openEditor(inspectDefId, ver.isLatest ? undefined : verNum)
                                }
                              >
                                <Eye className="size-3.5" />
                                View
                              </Button>
                              <Can I="update" a="Workflow">
                                {!ver.isLatest ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={revertMut.isPending}
                                    onClick={() =>
                                      revertMut.mutate({ definitionId: inspectDefId, version: verNum })
                                    }
                                  >
                                    <RotateCcw className="size-3.5" />
                                    Revert
                                  </Button>
                                ) : null}
                              </Can>
                              <Can I="delete" a="Workflow">
                                {!ver.isLatest && allVersions.length > 1 ? (
                                  <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    title={`Delete v${verNum}`}
                                    disabled={deleteVersionMut.isPending}
                                    onClick={() =>
                                      setDeleteVersionTarget({
                                        definitionId: inspectDefId,
                                        version: verNum,
                                      })
                                    }
                                  >
                                    <Trash2 className="size-3.5 text-destructive" />
                                  </Button>
                                ) : null}
                              </Can>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Consumers */}
                {(consumersQuery.data?.items?.length ?? 0) > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">Consuming Workflows</p>
                    <div className="space-y-1.5">
                      {consumersQuery.data?.items.map((c) => (
                        <button
                          key={c.definitionId ?? c.id}
                          type="button"
                          onClick={() => openEditor(c.definitionId ?? '')}
                          className="flex w-full items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-left text-xs hover:border-primary"
                        >
                          <span className="font-medium text-foreground">
                            {c.name || c.definitionId}
                          </span>
                          <ExternalLink className="size-3.5 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </ScrollArea>

          <SheetFooter className="mt-4 flex flex-wrap gap-2">
            <Can I="execute" a="Workflow">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setRunTarget({
                    definitionId: inspectDefId,
                    name: detailQuery.data?.name || inspectDefId,
                    inputs: detailQuery.data?.inputs
                      ? normalizeInputDefinitions(detailQuery.data.inputs)
                      : undefined,
                    outputs: detailQuery.data?.outputs
                      ? normalizeOutputDefinitions(detailQuery.data.outputs)
                      : undefined,
                    defaultVersionOptions: detailQuery.data?.isPublished
                      ? 'Published'
                      : 'LatestOrPublished',
                  })
                }
              >
                <Play className="size-3.5 text-success" />
                Run
              </Button>
            </Can>
            <Button size="sm" onClick={() => openEditor(inspectDefId)}>
              <Pencil className="size-3.5" />
              Open in Studio
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Create New Workflow Modal (Type + Required Name) */}
      <CreateWorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultKind="flowchart"
        isSubmitting={creatingNew}
        onConfirm={handleCreateNewConfirm}
      />

      {/* Import JSON Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Import Elsa Workflow JSON</DialogTitle>
            <DialogDescription>
              Paste an exported Elsa v3 WorkflowDefinitionModel JSON document to create or update a
              definition.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={12}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='{ "name": "My Workflow", "root": { "type": "Elsa.Flowchart", ... } }'
            className="font-mono text-xs"
          />
          {importError ? <p className="text-xs text-destructive">{importError}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleImportSubmit} disabled={importMut.isPending}>
              <Upload className="size-3.5" />
              {importMut.isPending ? 'Importing...' : 'Import'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Execute / Dispatch Dialog */}
      {runTarget ? (
        <WorkflowExecuteDialog
          open={Boolean(runTarget)}
          onOpenChange={(open) => {
            if (!open) setRunTarget(null);
          }}
          definitionId={runTarget.definitionId}
          workflowName={runTarget.name}
          inputs={runTarget.inputs}
          outputs={runTarget.outputs}
          defaultVersionOptions={runTarget.defaultVersionOptions}
        />
      ) : null}

      {/* Delete Confirmation */}
      <WorkflowConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Workflow Definition"
        description={`Delete "${deleteTarget?.name || deleteTarget?.definitionId}" and all its versions? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget?.definitionId) {
            deleteMut.mutate(deleteTarget.definitionId);
          }
        }}
      />

      {/* Delete Version Confirmation */}
      <WorkflowConfirmDialog
        open={Boolean(deleteVersionTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteVersionTarget(null);
        }}
        title="Delete Workflow Version"
        description={`Delete version v${deleteVersionTarget?.version ?? ''} of this workflow definition? This action cannot be undone.`}
        confirmLabel="Delete Version"
        destructive
        isPending={deleteVersionMut.isPending}
        onConfirm={() => {
          if (deleteVersionTarget) {
            deleteVersionMut.mutate(deleteVersionTarget);
          }
        }}
      />
    </WorkspaceTableShell>
  );
}
