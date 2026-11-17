import { useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { activateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useActivateJobFamily';
import { createJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useCreateJobFamily';
import { deactivateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useDeactivateJobFamily';
import { deleteJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useDeleteJobFamily';
import { getJobFamilyQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useGetJobFamily';
import { searchJobFamiliesQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useSearchJobFamilies';
import { updateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useUpdateJobFamily';
import type { JobFamilySummaryResponse } from '@/core/api/generated/types/JobFamilySummaryResponse';
import { createJobFamilyBodySchema } from '@/core/api/generated/zod/jobFamilies/createJobFamilySchema';
import { updateJobFamilyBodySchema } from '@/core/api/generated/zod/jobFamilies/updateJobFamilySchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  OrgDraftStatusBar,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  scopedQueryOptions,
  useOrgInvalidate,
} from '@/modules/organization/hooks/use-org-query';

interface JobFamilyFormState {
  code: string;
  name: string;
  intlName: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: JobFamilyFormState = {
  code: '',
  name: '',
  intlName: '',
  description: '',
  isActive: true,
};

export default function JobFamiliesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const invalidate = useOrgInvalidate();
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });

  const activeFilter: 'all' | 'active' | 'inactive' =
    search.status === 'active' || search.status === 'inactive' ? search.status : 'all';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFamilyFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<JobFamilySummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchJobFamiliesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          IsActive: activeFilter === 'all' ? undefined : activeFilter === 'active',
        },
      }),
    ),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobFamilyQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<JobFamilyFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      code: d.code,
      name: d.name,
      intlName: d.intlName,
      description: d.description ?? '',
      isActive: d.isActive,
    };
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<JobFamilyFormState>({
    draftKey: 'job-family',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved job family draft restored from IndexedDB.',
  });

  useEffect(() => {
    if (search.action !== 'create') return;
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, editingRefId, updateSearch]);

  const createMutation = useMutation({
    ...createJobFamilyMutationOptions(),
    onSuccess: () => {
      toast.success('Job family created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/job-families');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateJobFamilyMutationOptions(),
    onSuccess: () => {
      toast.success('Job family updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/job-families');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deleteJobFamilyMutationOptions(),
    onSuccess: () => {
      toast.success('Job family deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/organizations/job-families');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activateJobFamilyMutationOptions(),
    onSuccess: () => {
      toast.success('Job family activated');
      void invalidate('/api/v1/organizations/job-families');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to activate'),
  });

  const deactivateMutation = useMutation({
    ...deactivateJobFamilyMutationOptions(),
    onSuccess: () => {
      toast.success('Job family deactivated');
      void invalidate('/api/v1/organizations/job-families');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to deactivate'),
  });

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: JobFamilySummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      code: item.code,
      name: item.name,
      intlName: item.intlName,
      description: item.description ?? '',
      isActive: item.isActive,
    });
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRefId) {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        description: emptyToNull(form.description),
      };
      const result = validateWithZod(updateJobFamilyBodySchema, payload, [
        'code',
        'name',
        'intlName',
      ]);
      if (!result.success) {
        setErrors(result.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        description: emptyToNull(form.description),
        isActive: form.isActive,
      };
      const result = validateWithZod(createJobFamilyBodySchema, payload, [
        'code',
        'name',
        'intlName',
      ]);
      if (!result.success) {
        setErrors(result.errors);
        return;
      }
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? [];
  const { mutate: activateFamily } = activateMutation;
  const { mutate: deactivateFamily } = deactivateMutation;

  const columns = useMemo<ColumnDef<JobFamilySummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Job Family',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
          </div>
        ),
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <StatusPill status={row.original.isActive ? 'Active' : 'Inactive'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Can I="update" a="JobFamily">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivateFamily({ path: { refId: row.original.refId } })
                    : activateFamily({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="JobFamily">
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteTarget(row.original)}
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [activateFamily, deactivateFamily],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'status',
        label: 'status',
        value: activeFilter === 'all' ? '' : activeFilter,
        onChange: (val) => applyFilterPatch({ status: val || undefined }),
        options: [
          { label: 'Active', value: 'active' },
          { label: 'Inactive', value: 'inactive' },
        ],
        className: 'sm:w-32',
      },
    ],
    [activeFilter, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Define job family categories used to organize jobs across the tenant."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} families
            </Badge>
            <Badge variant="secondary" className="normal-case tracking-normal">
              {sectionTitle}
            </Badge>
            {draft.hasCreateDraft ? (
              <Badge variant="info" className="normal-case tracking-normal">
                Saved draft
              </Badge>
            ) : null}
          </>
        }
        actions={
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a="JobFamily">
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                New Job Family
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Job Families">
        <OrgDataTable
          data={items}
          columns={columns}
          search={{
            value: keyword,
            onChange: setKeyword,
            placeholder: 'Search code or name…',
          }}
          filters={tableFilters}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="FolderTree"
          emptyTitle="No job families"
          emptyDescription="Create job families (e.g. Engineering, Finance, Operations)."
          pagination={{
            pageNumber: Number(listQuery.data?.pageNumber ?? pageNumber),
            pageSize: clampGridPageSize(Number(listQuery.data?.pageSize ?? pageSize)),
            totalCount: Number(listQuery.data?.totalCount ?? 0),
            totalPages: Number(listQuery.data?.totalPages ?? 1),
            onPageChange: setPageNumber,
            onPageSizeChange: (nextSize) => {
              setPageSize(nextSize);
              setPageNumber(1);
            },
          }}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRefId ? 'Edit Job Family' : 'Create Job Family'}</DialogTitle>
            <DialogDescription>
              Define a job family category for classifying jobs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Code" required error={errors.code}>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="ENG"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Name" required error={errors.name}>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Engineering"
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                  placeholder="Engineering"
                />
              </FormField>
            </div>

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </FormField>

            {!editingRefId ? (
              <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                <span className="text-xs font-medium text-foreground">Active immediately</span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                />
              </div>
            ) : null}

            <OrgDraftStatusBar draft={draft} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createMutation.isPending ||
                  updateMutation.isPending ||
                  (Boolean(editingRefId) && editDetailQuery.isLoading)
                }
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving…'
                  : editingRefId
                    ? 'Save Changes'
                    : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Job Family"
        description={`Delete "${deleteTarget?.name ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
          }
        }}
      />
    </PageShell>
  );
}
