import { useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Ban, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getDocumentTypesQueryOptions } from '@/core/api/generated/hooks/documentTypes/useGetDocumentTypes';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { createPositionDelegationMutationOptions } from '@/core/api/generated/hooks/positionDelegations/useCreatePositionDelegation';
import { deletePositionDelegationMutationOptions } from '@/core/api/generated/hooks/positionDelegations/useDeletePositionDelegation';
import { getDelegationTypesQueryOptions } from '@/core/api/generated/hooks/positionDelegations/useGetDelegationTypes';
import { getPositionDelegationQueryOptions } from '@/core/api/generated/hooks/positionDelegations/useGetPositionDelegation';
import { revokePositionDelegationMutationOptions } from '@/core/api/generated/hooks/positionDelegations/useRevokePositionDelegation';
import { searchPositionDelegationsQueryOptions } from '@/core/api/generated/hooks/positionDelegations/useSearchPositionDelegations';
import { updatePositionDelegationMutationOptions } from '@/core/api/generated/hooks/positionDelegations/useUpdatePositionDelegation';
import { getPositionLookupsQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionLookups';
import type { PositionDelegationSummaryResponse } from '@/core/api/generated/types/PositionDelegationSummaryResponse';
import { createPositionDelegationBodySchema } from '@/core/api/generated/zod/positionDelegations/createPositionDelegationSchema';
import { updatePositionDelegationBodySchema } from '@/core/api/generated/zod/positionDelegations/updatePositionDelegationSchema';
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
import { Select } from '@/core/components/ui/select';
import { Textarea } from '@/core/components/ui/textarea';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { formatDate } from '@/core/utils/format';
import type { AppLanguage } from '@/core/api/contracts';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  OrgDraftStatusBar,
  parseDateToUtcIso,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  scopedQueryOptions,
  useOrgInvalidate,
} from '@/modules/organization/hooks/use-org-query';

interface DelegationFormState {
  legalEntityRefId: string;
  delegatorRefId: string;
  delegateRefId: string;
  type: string;
  docScope: string;
  validFrom: string;
  validTo: string;
  reason: string;
}

const INITIAL_FORM: DelegationFormState = {
  legalEntityRefId: '',
  delegatorRefId: '',
  delegateRefId: '',
  type: '',
  docScope: '',
  validFrom: new Date().toISOString().slice(0, 10),
  validTo: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  reason: '',
};

const EMPTY_DELEGATIONS: PositionDelegationSummaryResponse[] = [];

export default function PositionDelegationsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const revokedFilter: 'all' | 'active' | 'revoked' =
    search.status === 'active' || search.status === 'revoked' ? search.status : 'all';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<DelegationFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<PositionDelegationSummaryResponse | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<PositionDelegationSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchPositionDelegationsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          LegalEntityRefId: legalEntityFilter || undefined,
          IsRevoked: revokedFilter === 'all' ? undefined : revokedFilter === 'revoked',
        },
      }),
    ),
  );

  const legalEntitiesQuery = useQuery(
    scopedQueryOptions(scope, searchLegalEntitiesQueryOptions({ query: { PageSize: 100 } })),
  );

  const delegationTypesQuery = useQuery(
    scopedQueryOptions(scope, getDelegationTypesQueryOptions()),
  );

  const documentTypesQuery = useQuery(
    scopedQueryOptions(scope, getDocumentTypesQueryOptions()),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionDelegationQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<DelegationFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      legalEntityRefId: d.legalEntityRefId,
      delegatorRefId: d.delegator.refId,
      delegateRefId: d.delegate.refId,
      type: d.type.key,
      docScope: d.docScope ?? '',
      validFrom: d.validFrom.slice(0, 10),
      validTo: d.validTo.slice(0, 10),
      reason: d.reason ?? '',
    };
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<DelegationFormState>({
    draftKey: 'position-delegation',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved delegation rule draft restored from IndexedDB.',
  });

  useEffect(() => {
    if (search.action !== 'create') return;
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    if (search.legalEntityRefId) {
      setForm((f) => ({ ...f, legalEntityRefId: search.legalEntityRefId ?? f.legalEntityRefId }));
    }
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, search.legalEntityRefId, editingRefId, updateSearch]);

  const positionsQuery = useQuery(
    scopedQueryOptions(
      scope,
      getPositionLookupsQueryOptions({
        query: {
          LegalEntityRefId: form.legalEntityRefId || undefined,
          ActiveOnly: true,
        },
      }),
    ),
  );

  const createMutation = useMutation({
    ...createPositionDelegationMutationOptions(),
    onSuccess: () => {
      toast.success('Position delegation created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/position-delegations');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updatePositionDelegationMutationOptions(),
    onSuccess: () => {
      toast.success('Position delegation updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/position-delegations');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deletePositionDelegationMutationOptions(),
    onSuccess: () => {
      toast.success('Position delegation deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/organizations/position-delegations');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const revokeMutation = useMutation({
    ...revokePositionDelegationMutationOptions(),
    onSuccess: () => {
      toast.success('Delegation revoked');
      setRevokeTarget(null);
      void invalidate('/api/v1/organizations/position-delegations');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to revoke'),
  });

  const delegationTypes = delegationTypesQuery.data ?? [];
  const documentTypes = documentTypesQuery.data ?? [];
  const positions = positionsQuery.data ?? [];

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: PositionDelegationSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      legalEntityRefId: item.legalEntityRefId,
      delegatorRefId: item.delegatorRefId,
      delegateRefId: item.delegateRefId,
      type: item.type,
      docScope: item.docScope ?? '',
      validFrom: item.validFrom.slice(0, 10),
      validTo: item.validTo.slice(0, 10),
      reason: '',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validFromIso = parseDateToUtcIso(form.validFrom, false);
    const validToIso = parseDateToUtcIso(form.validTo, true);

    const dateErrors: Record<string, string> = {};
    if (!validFromIso) dateErrors.validFrom = 'Enter a valid start date';
    if (!validToIso) dateErrors.validTo = 'Enter a valid end date';
    if (validFromIso && validToIso && form.validTo < form.validFrom) {
      dateErrors.validTo = 'End date must be on or after start date';
    }
    const selectedType = delegationTypes.find((dt) => dt.key === form.type);
    if (selectedType?.requiresDocScope && !form.docScope.trim()) {
      dateErrors.docScope = 'Document scope is required for this delegation type';
    }
    if (Object.keys(dateErrors).length > 0) {
      setErrors(dateErrors);
      return;
    }

    if (editingRefId) {
      const payload = {
        type: form.type,
        docScope: emptyToNull(form.docScope),
        validFrom: validFromIso ?? '',
        validTo: validToIso ?? '',
        reason: emptyToNull(form.reason),
      };
      const res = validateWithZod(updatePositionDelegationBodySchema, payload, ['type']);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const payload = {
        legalEntityRefId: form.legalEntityRefId,
        delegatorRefId: form.delegatorRefId,
        delegateRefId: form.delegateRefId,
        type: form.type,
        docScope: emptyToNull(form.docScope),
        validFrom: validFromIso ?? '',
        validTo: validToIso ?? '',
        reason: emptyToNull(form.reason),
      };
      const res = validateWithZod(createPositionDelegationBodySchema, payload, [
        'legalEntityRefId',
        'delegatorRefId',
        'delegateRefId',
        'type',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_DELEGATIONS;

  const columns = useMemo<ColumnDef<PositionDelegationSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'delegatorTitle',
        header: 'Delegator',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.delegatorTitle}</div>
            <div className="font-mono text-xs text-muted-foreground">{row.original.delegatorCode}</div>
          </div>
        ),
      },
      {
        accessorKey: 'delegateTitle',
        header: 'Delegate',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.delegateTitle}</div>
            <div className="font-mono text-xs text-muted-foreground">{row.original.delegateCode}</div>
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type / Scope',
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{row.original.type}</Badge>
            {row.original.docScope ? (
              <Badge variant="secondary">{row.original.docScope}</Badge>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'validFrom',
        header: 'Effective Window',
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">
            {formatDate(row.original.validFrom, scope.language as AppLanguage)} →{' '}
            {formatDate(row.original.validTo, scope.language as AppLanguage)}
          </span>
        ),
      },
      {
        accessorKey: 'isRevoked',
        header: 'Status',
        cell: ({ row }) => (
          <StatusPill status={row.original.isRevoked ? 'Revoked' : 'Active'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Can I="update" a="PositionDelegation">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              {!row.original.isRevoked ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setRevokeTarget(row.original)}
                  title="Revoke delegation"
                >
                  <Ban className="size-3.5" />
                </Button>
              ) : null}
            </Can>
            <Can I="delete" a="PositionDelegation">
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
    [],
  );

  const legalEntities = legalEntitiesQuery.data?.items;

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'legalEntity',
        label: 'legal entities',
        value: legalEntityFilter,
        onChange: (val) => applyFilterPatch({ legalEntityRefId: val || undefined }),
        options: (legalEntities ?? []).map((le) => ({
          label: `${le.code} · ${le.legalName}`,
          value: le.refId,
        })),
      },
      {
        id: 'status',
        label: 'status',
        value: revokedFilter === 'all' ? '' : revokedFilter,
        onChange: (val) => applyFilterPatch({ status: val || undefined }),
        options: [
          { label: 'Active', value: 'active' },
          { label: 'Revoked', value: 'revoked' },
        ],
        className: 'sm:w-36',
      },
    ],
    [legalEntityFilter, legalEntities, revokedFilter, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage authority and approval delegations between positions with document scopes and validity windows."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} delegations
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
            <Can I="create" a="PositionDelegation">
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                New Delegation
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Position Delegations">
        <OrgDataTable
          data={items}
          columns={columns}
          search={{
            value: keyword,
            onChange: setKeyword,
            filterLocally: true,
            placeholder: 'Filter loaded delegations…',
          }}
          filters={tableFilters}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="ArrowLeftRight"
          emptyTitle="No position delegations"
          emptyDescription="Create a delegation rule to route approvals during absences or acting roles."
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
            <DialogTitle>
              {editingRefId ? 'Edit Position Delegation' : 'Create Position Delegation'}
            </DialogTitle>
            <DialogDescription>
              Configure delegator, delegate, delegation type, and effective dates.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingRefId ? (
              <>
                <FormField label="Legal Entity" required error={errors.legalEntityRefId}>
                  <Select
                    value={form.legalEntityRefId}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        legalEntityRefId: e.target.value,
                        delegatorRefId: '',
                        delegateRefId: '',
                      }))
                    }
                  >
                    <option value="">Select legal entity…</option>
                    {(legalEntitiesQuery.data?.items ?? []).map((le) => (
                      <option key={le.refId} value={le.refId}>
                        {le.code} · {le.legalName}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Delegator Position" required error={errors.delegatorRefId}>
                    <Select
                      value={form.delegatorRefId}
                      onChange={(e) => setForm((f) => ({ ...f, delegatorRefId: e.target.value }))}
                    >
                      <option value="">Select delegator…</option>
                      {positions.map((pos) => (
                        <option key={pos.refId} value={pos.refId}>
                          {pos.code} · {pos.title}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Delegate Position" required error={errors.delegateRefId}>
                    <Select
                      value={form.delegateRefId}
                      onChange={(e) => setForm((f) => ({ ...f, delegateRefId: e.target.value }))}
                    >
                      <option value="">Select delegate…</option>
                      {positions
                        .filter((pos) => pos.refId !== form.delegatorRefId)
                        .map((pos) => (
                          <option key={pos.refId} value={pos.refId}>
                            {pos.code} · {pos.title}
                          </option>
                        ))}
                    </Select>
                  </FormField>
                </div>
              </>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Delegation Type" required error={errors.type}>
                <Select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                >
                  <option value="">Select type…</option>
                  {delegationTypes.map((dt) => (
                    <option key={dt.key} value={dt.key}>
                      {dt.displayName}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Document Scope" error={errors.docScope}>
                <Select
                  value={form.docScope}
                  onChange={(e) => setForm((f) => ({ ...f, docScope: e.target.value }))}
                >
                  <option value="">All documents</option>
                  {documentTypes.map((doc) => (
                    <option key={doc.code} value={doc.code}>
                      {doc.code} · {doc.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Valid From" required error={errors.validFrom}>
                <Input
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))}
                />
              </FormField>
              <FormField label="Valid To" required error={errors.validTo}>
                <Input
                  type="date"
                  value={form.validTo}
                  onChange={(e) => setForm((f) => ({ ...f, validTo: e.target.value }))}
                />
              </FormField>
            </div>

            <FormField label="Reason" error={errors.reason}>
              <Textarea
                rows={2}
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Optional reason or coverage notes…"
              />
            </FormField>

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
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke Position Delegation"
        description={`Revoke delegation from ${revokeTarget?.delegatorTitle ?? ''} to ${revokeTarget?.delegateTitle ?? ''}?`}
        confirmLabel="Revoke"
        destructive
        isPending={revokeMutation.isPending}
        onConfirm={() => {
          if (revokeTarget) {
            revokeMutation.mutate({ path: { refId: revokeTarget.refId } });
          }
        }}
      />

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Position Delegation"
        description={`Delete this delegation rule permanently?`}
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
