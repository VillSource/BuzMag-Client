import { useCallback, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Ban, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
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
import type { PositionDelegationDetailResponse } from '@/core/api/generated/types/PositionDelegationDetailResponse';
import type { PositionDelegationSummaryResponse } from '@/core/api/generated/types/PositionDelegationSummaryResponse';
import { createPositionDelegationBodySchema } from '@/core/api/generated/zod/positionDelegations/createPositionDelegationSchema';
import { updatePositionDelegationBodySchema } from '@/core/api/generated/zod/positionDelegations/updatePositionDelegationSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import { Textarea } from '@/core/components/ui/textarea';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { formatDate } from '@/core/utils/format';
import {
  orgActionsColumn,
  OrgFormDialog,
  OrgHeaderMeta,
} from '@/modules/organization/components/org-crud-ui';
import {
  clampGridPageSize,
  OrgDataTable,
  type DataGridFilter,
} from '@/modules/organization/components/org-data-table';
import {
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  parseDateToUtcIso,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgFormDialog } from '@/modules/organization/hooks/use-org-form-dialog';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  orgCrudMessages,
  useOrgMutationHandlers,
} from '@/modules/organization/hooks/use-org-mutation-handlers';
import { scopedQueryOptions } from '@/modules/organization/hooks/use-org-query';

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
const CASL_SUBJECT = 'PositionDelegation';
const API_PREFIX = '/api/v1/organizations/position-delegations';
const messages = {
  ...orgCrudMessages('Position delegation'),
  revoke: { success: 'Delegation revoked', failure: 'Failed to revoke' },
};

function summaryToFormState(item: PositionDelegationSummaryResponse): DelegationFormState {
  return {
    legalEntityRefId: item.legalEntityRefId,
    delegatorRefId: item.delegatorRefId,
    delegateRefId: item.delegateRefId,
    type: item.type,
    docScope: item.docScope ?? '',
    validFrom: item.validFrom.slice(0, 10),
    validTo: item.validTo.slice(0, 10),
    reason: '',
  };
}

function detailToFormState(detail: PositionDelegationDetailResponse): DelegationFormState {
  return {
    legalEntityRefId: detail.legalEntityRefId,
    delegatorRefId: detail.delegator.refId,
    delegateRefId: detail.delegate.refId,
    type: detail.type.key,
    docScope: detail.docScope ?? '',
    validFrom: detail.validFrom.slice(0, 10),
    validTo: detail.validTo.slice(0, 10),
    reason: detail.reason ?? '',
  };
}

export default function PositionDelegationsPage({
  module,
  menu,
  sectionId,
  search,
}: WorkspacePageProps) {
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    toGridPagination,
    pageNumber,
    pageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const revokedFilter: 'all' | 'active' | 'revoked' =
    search.status === 'active' || search.status === 'revoked' ? search.status : 'all';

  const [deleteTarget, setDeleteTarget] = useState<PositionDelegationSummaryResponse | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<PositionDelegationSummaryResponse | null>(null);

  const prefillLegalEntity = useCallback(
    (setForm: React.Dispatch<React.SetStateAction<DelegationFormState>>) => {
      if (!search.legalEntityRefId) return;
      setForm((f) => ({
        ...f,
        legalEntityRefId: search.legalEntityRefId ?? f.legalEntityRefId,
      }));
    },
    [search.legalEntityRefId],
  );

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
    onActionCreate: prefillLegalEntity,
  });
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;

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
  const documentTypesQuery = useQuery(scopedQueryOptions(scope, getDocumentTypesQueryOptions()));
  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionDelegationQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });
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

  const serverEditValues = useMemo<DelegationFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<DelegationFormState>({
    draftKey: 'position-delegation',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved delegation rule draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createPositionDelegationMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updatePositionDelegationMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deletePositionDelegationMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const revokeMutation = useMutation({
    ...revokePositionDelegationMutationOptions(),
    ...mutationHandlers(messages.revoke, () => setRevokeTarget(null)),
  });

  const delegationTypes = delegationTypesQuery.data ?? [];
  const documentTypes = documentTypesQuery.data ?? [];
  const positions = positionsQuery.data ?? [];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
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
      return dialog.setErrors(dateErrors);
    }

    const common = {
      type: form.type,
      docScope: emptyToNull(form.docScope),
      validFrom: validFromIso ?? '',
      validTo: validToIso ?? '',
      reason: emptyToNull(form.reason),
    };

    if (editingRefId) {
      const res = validateWithZod(updatePositionDelegationBodySchema, common, ['type']);
      if (!res.success) return dialog.setErrors(res.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        createPositionDelegationBodySchema,
        {
          ...common,
          legalEntityRefId: form.legalEntityRefId,
          delegatorRefId: form.delegatorRefId,
          delegateRefId: form.delegateRefId,
        },
        ['legalEntityRefId', 'delegatorRefId', 'delegateRefId', 'type'],
      );
      if (!res.success) return dialog.setErrors(res.errors);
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
            <div className="font-mono text-xs text-muted-foreground">
              {row.original.delegatorCode}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'delegateTitle',
        header: 'Delegate',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.delegateTitle}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {row.original.delegateCode}
            </div>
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
      orgActionsColumn((item) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Can I="update" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => openEdit(item.refId, summaryToFormState(item))}
              title="Edit"
            >
              <Pencil className="size-3.5" />
            </Button>
            {!item.isRevoked ? (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setRevokeTarget(item)}
                title="Revoke delegation"
              >
                <Ban className="size-3.5" />
              </Button>
            ) : null}
          </Can>
          <Can I="delete" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleteTarget(item)}
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </Can>
        </div>
      )),
    ],
    [openEdit, scope.language],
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
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} delegations`}
            sectionTitle={sectionTitle}
            hasCreateDraft={draft.hasCreateDraft}
          />
        }
        actions={
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a={CASL_SUBJECT}>
              <Button size="sm" onClick={dialog.openCreate}>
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
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Position Delegation' : 'Create Position Delegation'}
        description="Configure delegator, delegate, delegation type, and effective dates."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        {!isEditing ? (
          <>
            <FormField label="Legal Entity" required error={dialog.errors.legalEntityRefId}>
              <Select
                value={form.legalEntityRefId}
                onChange={(e) =>
                  dialog.setForm((f) => ({
                    ...f,
                    legalEntityRefId: e.target.value,
                    delegatorRefId: '',
                    delegateRefId: '',
                  }))
                }
              >
                <option value="">Select legal entity…</option>
                {(legalEntities ?? []).map((le) => (
                  <option key={le.refId} value={le.refId}>
                    {le.code} · {le.legalName}
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Delegator Position" required error={dialog.errors.delegatorRefId}>
                <Select
                  value={form.delegatorRefId}
                  onChange={(e) => setField('delegatorRefId', e.target.value)}
                >
                  <option value="">Select delegator…</option>
                  {positions.map((pos) => (
                    <option key={pos.refId} value={pos.refId}>
                      {pos.code} · {pos.title}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Delegate Position" required error={dialog.errors.delegateRefId}>
                <Select
                  value={form.delegateRefId}
                  onChange={(e) => setField('delegateRefId', e.target.value)}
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
          <FormField label="Delegation Type" required error={dialog.errors.type}>
            <Select value={form.type} onChange={(e) => setField('type', e.target.value)}>
              <option value="">Select type…</option>
              {delegationTypes.map((dt) => (
                <option key={dt.key} value={dt.key}>
                  {dt.displayName}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Document Scope" error={dialog.errors.docScope}>
            <Select value={form.docScope} onChange={(e) => setField('docScope', e.target.value)}>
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
          <FormField label="Valid From" required error={dialog.errors.validFrom}>
            <Input
              type="date"
              value={form.validFrom}
              onChange={(e) => setField('validFrom', e.target.value)}
            />
          </FormField>
          <FormField label="Valid To" required error={dialog.errors.validTo}>
            <Input
              type="date"
              value={form.validTo}
              onChange={(e) => setField('validTo', e.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Reason" error={dialog.errors.reason}>
          <Textarea
            rows={2}
            value={form.reason}
            onChange={(e) => setField('reason', e.target.value)}
            placeholder="Optional reason or coverage notes…"
          />
        </FormField>
      </OrgFormDialog>

      <ConfirmActionDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke Position Delegation"
        description={`Revoke delegation from ${revokeTarget?.delegatorTitle ?? ''} to ${revokeTarget?.delegateTitle ?? ''}?`}
        confirmLabel="Revoke"
        destructive
        isPending={revokeMutation.isPending}
        onConfirm={() => {
          if (revokeTarget) revokeMutation.mutate({ path: { refId: revokeTarget.refId } });
        }}
      />

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Position Delegation"
        description="Delete this delegation rule permanently?"
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}
