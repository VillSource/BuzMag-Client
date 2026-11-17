import { useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { activateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useActivateOrganizationUnitType';
import { createOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useCreateOrganizationUnitType';
import { deactivateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useDeactivateOrganizationUnitType';
import { deleteOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useDeleteOrganizationUnitType';
import { getOrganizationUnitTypeQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useGetOrganizationUnitType';
import { searchOrganizationUnitTypesQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useSearchOrganizationUnitTypes';
import { updateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useUpdateOrganizationUnitType';
import type { OrganizationUnitTypeSummaryResponse } from '@/core/api/generated/types/OrganizationUnitTypeSummaryResponse';
import { createOrganizationUnitTypeBodySchema } from '@/core/api/generated/zod/organizationUnitTypes/createOrganizationUnitTypeSchema';
import { updateOrganizationUnitTypeBodySchema } from '@/core/api/generated/zod/organizationUnitTypes/updateOrganizationUnitTypeSchema';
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

interface UnitTypeFormState {
  code: string;
  name: string;
  intlName: string;
  level: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: UnitTypeFormState = {
  code: '',
  name: '',
  intlName: '',
  level: '1',
  description: '',
  isActive: true,
};

export default function UnitTypesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  const [form, setForm] = useState<UnitTypeFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<OrganizationUnitTypeSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitTypesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          IsActive: activeFilter === 'all' ? undefined : activeFilter === 'active',
        },
      }),
    ),
  );

  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitTypeQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<UnitTypeFormState | null>(() => {
    const d = detailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      code: d.code,
      name: d.name,
      intlName: d.intlName,
      level: String(d.level),
      description: d.description ?? '',
      isActive: d.isActive,
    };
  }, [editingRefId, detailQuery.data]);

  const draft = useOrgAutoDraft<UnitTypeFormState>({
    draftKey: 'unit-type',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved unit type draft restored from IndexedDB.',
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
    ...createOrganizationUnitTypeMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit type created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/unit-types');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateOrganizationUnitTypeMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit type updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/unit-types');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deleteOrganizationUnitTypeMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit type deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/organizations/unit-types');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activateOrganizationUnitTypeMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit type activated');
      void invalidate('/api/v1/organizations/unit-types');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to activate'),
  });

  const deactivateMutation = useMutation({
    ...deactivateOrganizationUnitTypeMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit type deactivated');
      void invalidate('/api/v1/organizations/unit-types');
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

  const openEdit = (item: OrganizationUnitTypeSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      code: item.code,
      name: item.name,
      intlName: item.intlName,
      level: String(item.level),
      description: item.description ?? '',
      isActive: item.isActive,
    });
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericLevel = Number(form.level);

    if (editingRefId) {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        level: Number.isNaN(numericLevel) ? 0 : numericLevel,
        description: emptyToNull(form.description),
      };
      const result = validateWithZod(updateOrganizationUnitTypeBodySchema, payload, [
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
        level: Number.isNaN(numericLevel) ? 0 : numericLevel,
        description: emptyToNull(form.description),
        isActive: form.isActive,
      };
      const result = validateWithZod(createOrganizationUnitTypeBodySchema, payload, [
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
  const { mutate: activateUnitType } = activateMutation;
  const { mutate: deactivateUnitType } = deactivateMutation;

  const columns = useMemo<ColumnDef<OrganizationUnitTypeSummaryResponse, unknown>[]>(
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
        header: 'Name',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
          </div>
        ),
      },
      {
        accessorKey: 'level',
        header: 'Level',
        cell: ({ row }) => (
          <Badge variant="outline" className="tabular">
            Level {String(row.original.level)}
          </Badge>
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
            <Can I="update" a="OrganizationUnitType">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivateUnitType({ path: { refId: row.original.refId } })
                    : activateUnitType({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="OrganizationUnitType">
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
    [activateUnitType, deactivateUnitType],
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
        description="Define organization unit types and hierarchy levels used when creating organization units."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} types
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
            <Can I="create" a="OrganizationUnitType">
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                New Unit Type
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Organization Unit Types">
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
          emptyIcon="Layers"
          emptyTitle="No unit types"
          emptyDescription="Create your first organization unit type (e.g. Company, Division, Department)."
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
            <DialogTitle>{editingRefId ? 'Edit Unit Type' : 'Create Unit Type'}</DialogTitle>
            <DialogDescription>
              {editingRefId && detailQuery.data
                ? `Editing ${detailQuery.data.code} · ${detailQuery.data.name}`
                : 'Define a reusable organization unit type and hierarchy level.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Code" required error={errors.code}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="DEPT"
                />
              </FormField>
              <FormField label="Hierarchy Level" required error={errors.level}>
                <Input
                  type="number"
                  min={1}
                  value={form.level}
                  onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Name" required error={errors.name}>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Department"
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                  placeholder="Department"
                />
              </FormField>
            </div>

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Optional description…"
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
                  (Boolean(editingRefId) && detailQuery.isLoading)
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
        title="Delete Organization Unit Type"
        description={`Delete "${deleteTarget?.name ?? ''}" (${deleteTarget?.code ?? ''})? This cannot be undone.`}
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
