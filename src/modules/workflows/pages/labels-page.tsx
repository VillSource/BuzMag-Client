import { useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { BarChart3, ChevronDown, ChevronUp, Copy, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { DataGrid } from '@/core/components/ui/data-grid';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { MetricCard, WorkspaceTableShell } from '@/core/components/ui/page-kit';
import { Textarea } from '@/core/components/ui/textarea';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  createWorkflowLabelMutationOptions,
  deleteWorkflowLabelMutationOptions,
  updateWorkflowLabelMutationOptions,
  workflowLabelsListQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { WorkflowConfirmDialog } from '@/modules/workflows/components/workflow-confirm-dialog';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowModulePage,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import { useWorkflowsStore } from '@/modules/workflows/stores/use-workflows-store';
import type { WorkflowLabelModel } from '@/modules/workflows/types/elsa.types';

const EMPTY_LABELS: WorkflowLabelModel[] = [];

export default function WorkflowLabelsPage(props: WorkspacePageProps) {
  const invalidate = useWorkflowInvalidate();
  const showListStats = useWorkflowsStore((state) => state.showListStats);
  const toggleListStats = useWorkflowsStore((state) => state.toggleListStats);
  const { scope, copyDeepLink, keyword, setKeyword } = useWorkflowModulePage({
    ...props,
    defaultPageSize: 15,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowLabelModel | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<WorkflowLabelModel | null>(null);

  const labelsQuery = useQuery(scopedWorkflowQueryOptions(scope, workflowLabelsListQueryOptions()));

  const createMut = useMutation({
    ...createWorkflowLabelMutationOptions(),
    onSuccess: () => {
      toast.success('Label created');
      setDialogOpen(false);
      void invalidate('/api/v1/elsa/labels');
    },
    onError: (err) => toast.error('Create failed', { description: err.message }),
  });

  const updateMut = useMutation({
    ...updateWorkflowLabelMutationOptions(),
    onSuccess: () => {
      toast.success('Label updated');
      setDialogOpen(false);
      void invalidate('/api/v1/elsa/labels');
    },
    onError: (err) => toast.error('Update failed', { description: err.message }),
  });

  const deleteMut = useMutation({
    ...deleteWorkflowLabelMutationOptions(),
    onSuccess: () => {
      toast.success('Label deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/elsa/labels');
    },
    onError: (err) => toast.error('Delete failed', { description: err.message }),
  });

  const items = labelsQuery.data?.items ?? EMPTY_LABELS;
  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.description ?? '').toLowerCase().includes(q),
    );
  }, [items, keyword]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDialogOpen(true);
  };

  const openEdit = (label: WorkflowLabelModel) => {
    setEditing(label);
    setName(label.name);
    setDescription(label.description ?? '');
    setDialogOpen(true);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Label name is required');
      return;
    }
    if (editing) {
      updateMut.mutate({ id: editing.id, name: trimmed, description: description.trim() || null });
    } else {
      createMut.mutate({ name: trimmed, description: description.trim() || null });
    }
  };

  const columns = useMemo<ColumnDef<WorkflowLabelModel, unknown>[]>(
    () => [
      {
        id: 'name',
        header: 'Label',
        accessorFn: (row) => row.name,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Tags className="size-3.5 text-primary" />
            <span className="font-medium text-foreground">{row.original.name}</span>
          </div>
        ),
      },
      {
        id: 'description',
        header: 'Description',
        accessorFn: (row) => row.description ?? '',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.description || '—'}</span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Can I="update" a="Workflow">
              <Button
                size="icon-sm"
                variant="ghost"
                title="Edit Label"
                onClick={() => openEdit(row.original)}
              >
                <Pencil className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="Workflow">
              <Button
                size="icon-sm"
                variant="ghost"
                title="Delete Label"
                onClick={() => setDeleteTarget(row.original)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <WorkspaceTableShell
      meta={
        <Badge variant="outline" className="font-mono text-[11px] tabular">
          {items.length} labels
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
          <Can I="create" a="Workflow">
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-3.5" />
              New Label
            </Button>
          </Can>
        </>
      }
      summary={
        showListStats ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <MetricCard
              label="Total Labels"
              value={String(items.length)}
              footnote="Synced with Elsa /api/v1/elsa/labels"
              icon="Tags"
              tone="primary"
            />
            <MetricCard
              label="Matching Filter"
              value={String(filteredItems.length)}
              footnote="Visible in table"
              icon="Search"
              tone="info"
            />
          </div>
        ) : null
      }
    >
      <DataGrid
        fillViewport
        data={filteredItems}
        columns={columns}
        isLoading={labelsQuery.isLoading}
        isError={labelsQuery.isError}
        error={labelsQuery.error}
        onRetry={() => void labelsQuery.refetch()}
        getRowId={(row) => row.id}
        search={{
          value: keyword,
          onChange: setKeyword,
          filterLocally: false,
          placeholder: 'Filter labels...',
        }}
        emptyIcon="Tags"
        emptyTitle="No workflow labels yet"
        emptyDescription="Create labels to group approval, HR, and finance workflows."
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Label' : 'New Workflow Label'}</DialogTitle>
            <DialogDescription>Classify workflow definitions across your tenant.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. HR Approval"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description</Label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={createMut.isPending || updateMut.isPending}
            >
              {editing ? 'Save Changes' : 'Create Label'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <WorkflowConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Label"
        description={`Delete label "${deleteTarget?.name}"?`}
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
