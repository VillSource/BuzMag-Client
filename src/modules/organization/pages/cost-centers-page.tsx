import { useCallback, useMemo, useRef, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef, type GroupingState } from '@tanstack/react-table';
import { Lock, LockOpen, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { activateCostCenterMutationOptions } from '@/core/api/generated/hooks/costCenters/useActivateCostCenter';
import { blockCostCenterPostingMutationOptions } from '@/core/api/generated/hooks/costCenters/useBlockCostCenterPosting';
import { createCostCenterMutationOptions } from '@/core/api/generated/hooks/costCenters/useCreateCostCenter';
import { deactivateCostCenterMutationOptions } from '@/core/api/generated/hooks/costCenters/useDeactivateCostCenter';
import { deleteCostCenterMutationOptions } from '@/core/api/generated/hooks/costCenters/useDeleteCostCenter';
import { getCostCenterQueryOptions } from '@/core/api/generated/hooks/costCenters/useGetCostCenter';
import { getCostCenterFunctionTypesQueryOptions } from '@/core/api/generated/hooks/costCenters/useGetCostCenterFunctionTypes';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { unblockCostCenterPostingMutationOptions } from '@/core/api/generated/hooks/costCenters/useUnblockCostCenterPosting';
import { updateCostCenterMutationOptions } from '@/core/api/generated/hooks/costCenters/useUpdateCostCenter';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { getPositionLookupsQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionLookups';
import type { CostCenterDetailResponse } from '@/core/api/generated/types/CostCenterDetailResponse';
import type { CostCenterFunctionTypeResponse } from '@/core/api/generated/types/CostCenterFunctionTypeResponse';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import { createCostCenterBodySchema } from '@/core/api/generated/zod/costCenters/createCostCenterSchema';
import { updateCostCenterBodySchema } from '@/core/api/generated/zod/costCenters/updateCostCenterSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgDeleteDialog,
  OrgFormDialog,
  OrgHeaderMeta,
  orgNameColumn,
  OrgSwitchField,
  OrgTextareaField,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import {
  clampGridPageSize,
  OrgDataTable,
  type DataGridFilter,
} from '@/modules/organization/components/org-data-table';
import {
  collectDescendantIds,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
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

interface CostCenterFormState {
  legalEntityRefId: string;
  code: string;
  name: string;
  intlName: string;
  functionType: string;
  parentRefId: string;
  orgUnitRefId: string;
  responsibleRefId: string;
  description: string;
  isActive: boolean;
  isPostingBlocked: boolean;
}

const INITIAL_FORM: CostCenterFormState = {
  legalEntityRefId: '',
  code: '',
  name: '',
  intlName: '',
  functionType: '',
  parentRefId: '',
  orgUnitRefId: '',
  responsibleRefId: '',
  description: '',
  isActive: true,
  isPostingBlocked: false,
};

const EMPTY_ITEMS: CostCenterSummaryResponse[] = [];
const EMPTY_FUNCTION_TYPES: CostCenterFunctionTypeResponse[] = [];
const EMPTY_GROUPING: GroupingState = [];

const CASL_SUBJECT = 'CostCenter';
const API_PREFIX = '/api/v1/organizations/cost-centers';
const UPDATE_REQUIRED = ['code', 'name', 'intlName', 'functionType'] as const;
const CREATE_REQUIRED = ['legalEntityRefId', ...UPDATE_REQUIRED] as const;

const messages = {
  ...orgCrudMessages('Cost center'),
  block: { success: 'Posting blocked', failure: 'Failed to block posting' },
  unblock: { success: 'Posting unblocked', failure: 'Failed to unblock posting' },
};

function summaryToFormState(item: CostCenterSummaryResponse): CostCenterFormState {
  return {
    legalEntityRefId: item.legalEntityRefId,
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    functionType: item.functionType,
    parentRefId: item.parentRefId ?? '',
    orgUnitRefId: item.orgUnitRefId ?? '',
    responsibleRefId: item.responsibleRefId ?? '',
    description: '',
    isActive: item.isActive,
    isPostingBlocked: item.isPostingBlocked,
  };
}

function detailToFormState(detail: CostCenterDetailResponse): CostCenterFormState {
  return {
    legalEntityRefId: detail.legalEntityRefId,
    code: detail.code,
    name: detail.name,
    intlName: detail.intlName,
    functionType: detail.functionType.key,
    parentRefId: detail.parent?.refId ?? '',
    orgUnitRefId: detail.orgUnitRefId ?? '',
    responsibleRefId: detail.responsibleRefId ?? '',
    description: detail.description ?? '',
    isActive: detail.isActive,
    isPostingBlocked: detail.isPostingBlocked,
  };
}

export default function CostCentersPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 20 });
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const functionFilter = search.functionType ?? '';
  const groupBy: 'none' | 'legalEntityName' | 'functionType' =
    search.group === 'legalEntityName' || search.group === 'functionType' ? search.group : 'none';

  const [deleteTarget, setDeleteTarget] = useState<CostCenterSummaryResponse | null>(null);
  const linkPrefillRef = useRef<{ legalEntityRefId: string } | null>(null);

  const functionTypesQuery = useQuery(
    scopedQueryOptions(scope, getCostCenterFunctionTypesQueryOptions()),
  );

  // Support deep link from Legal Entity -> Create Cost Center
  const handleActionCreate = useCallback(
    (setForm: React.Dispatch<React.SetStateAction<CostCenterFormState>>) => {
      if (search.legalEntityRefId) {
        linkPrefillRef.current = { legalEntityRefId: search.legalEntityRefId };
      }
      setForm({
        ...INITIAL_FORM,
        legalEntityRefId: search.legalEntityRefId ?? '',
        functionType: functionTypesQuery.data?.[0]?.key ?? '',
      });
    },
    [search.legalEntityRefId, functionTypesQuery.data],
  );

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
    onActionCreate: handleActionCreate,
  });
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          FunctionType: functionFilter || undefined,
        },
      }),
    ),
  );

  const legalEntitiesQuery = useQuery(
    scopedQueryOptions(scope, searchLegalEntitiesQueryOptions({ query: { PageSize: 100 } })),
  );

  const orgUnitsQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
          RootOnly: false,
          VacantManagerOnly: false,
        },
      }),
    ),
  );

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

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getCostCenterQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const parentCandidatesQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
        },
      }),
    ),
    enabled: Boolean(dialog.dialogOpen && form.legalEntityRefId),
  });

  const serverEditValues = useMemo<CostCenterFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const setFormFromDraft = useCallback(
    (next: CostCenterFormState) => {
      const prefill = linkPrefillRef.current;
      if (prefill) {
        linkPrefillRef.current = null;
        dialog.setForm({ ...next, legalEntityRefId: prefill.legalEntityRefId });
        return;
      }
      dialog.setForm(next);
    },
    [dialog.setForm],
  );

  const draft = useOrgAutoDraft<CostCenterFormState>({
    draftKey: 'cost-center',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: setFormFromDraft,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved cost center draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createCostCenterMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateCostCenterMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteCostCenterMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const activateMutation = useMutation({
    ...activateCostCenterMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateCostCenterMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });
  const blockMutation = useMutation({
    ...blockCostCenterPostingMutationOptions(),
    ...mutationHandlers(messages.block),
  });
  const unblockMutation = useMutation({
    ...unblockCostCenterPostingMutationOptions(),
    ...mutationHandlers(messages.unblock),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const common = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      functionType: form.functionType,
      parentRefId: emptyToNull(form.parentRefId),
      orgUnitRefId: emptyToNull(form.orgUnitRefId),
      responsibleRefId: emptyToNull(form.responsibleRefId),
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const res = validateWithZod(updateCostCenterBodySchema, common, UPDATE_REQUIRED);
      if (!res.success) return dialog.setErrors(res.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        createCostCenterBodySchema,
        {
          ...common,
          legalEntityRefId: form.legalEntityRefId,
          isActive: form.isActive,
          isPostingBlocked: form.isPostingBlocked,
        },
        CREATE_REQUIRED,
      );
      if (!res.success) return dialog.setErrors(res.errors);
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_ITEMS;
  const legalEntities = legalEntitiesQuery.data?.items ?? [];
  const functionTypes = functionTypesQuery.data ?? EMPTY_FUNCTION_TYPES;
  const functionTypeMap = useMemo(
    () => new Map(functionTypes.map((ft) => [ft.key, ft])),
    [functionTypes],
  );
  const grouping = useMemo<GroupingState>(
    () => (groupBy === 'none' ? EMPTY_GROUPING : [groupBy]),
    [groupBy],
  );

  const sameEntityCostCenters = useMemo(() => {
    const candidates = parentCandidatesQuery.data?.items ?? EMPTY_ITEMS;
    const blocked = editingRefId
      ? collectDescendantIds(editingRefId, candidates)
      : new Set<string>();
    return candidates.filter(
      (cc) => cc.legalEntityRefId === form.legalEntityRefId && !blocked.has(cc.refId),
    );
  }, [parentCandidatesQuery.data?.items, form.legalEntityRefId, editingRefId]);

  const { mutate: activateCostCenter } = activateMutation;
  const { mutate: deactivateCostCenter } = deactivateMutation;
  const { mutate: blockPosting } = blockMutation;
  const { mutate: unblockPosting } = unblockMutation;

  const columns = useMemo<ColumnDef<CostCenterSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      orgNameColumn('Cost Center'),
      {
        accessorKey: 'legalEntityName',
        header: 'Legal Entity',
        cell: ({ row }) => <span className="text-xs">{row.original.legalEntityName}</span>,
      },
      {
        accessorKey: 'functionType',
        header: 'Function Type',
        cell: ({ row }) => {
          const ft = functionTypeMap.get(row.original.functionType);
          const statementLine = ft?.financialStatementLine ?? row.original.functionType;
          const displayName = ft?.displayName ?? row.original.functionType;
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="inline-flex cursor-help focus:outline-none">
                  <Badge variant="outline">{statementLine}</Badge>
                </span>
              </TooltipTrigger>
              <TooltipContent>{displayName}</TooltipContent>
            </Tooltip>
          );
        },
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <StatusPill status={row.original.isActive ? 'Active' : 'Inactive'} />
            {row.original.isPostingBlocked ? <StatusPill status="Blocked" /> : null}
          </div>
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
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                item.isPostingBlocked
                  ? unblockPosting({ path: { refId: item.refId } })
                  : blockPosting({ path: { refId: item.refId } })
              }
              title={item.isPostingBlocked ? 'Unblock posting' : 'Block posting'}
            >
              {item.isPostingBlocked ? (
                <LockOpen className="size-3.5" />
              ) : (
                <Lock className="size-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                item.isActive
                  ? deactivateCostCenter({ path: { refId: item.refId } })
                  : activateCostCenter({ path: { refId: item.refId } })
              }
              title={item.isActive ? 'Deactivate' : 'Activate'}
            >
              <Power className="size-3.5" />
            </Button>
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
    [activateCostCenter, blockPosting, deactivateCostCenter, functionTypeMap, openEdit, unblockPosting],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'legalEntity',
        label: 'legal entities',
        value: legalEntityFilter,
        onChange: (val) => applyFilterPatch({ legalEntityRefId: val || undefined }),
        options: legalEntities.map((le) => ({
          label: `${le.code} · ${le.legalName}`,
          value: le.refId,
        })),
      },
      {
        id: 'functionType',
        label: 'functions',
        value: functionFilter,
        onChange: (val) => applyFilterPatch({ functionType: val || undefined }),
        options: functionTypes.map((ft) => ({ label: ft.displayName, value: ft.key })),
        className: 'sm:w-40',
      },
    ],
    [legalEntityFilter, legalEntities, functionFilter, functionTypes, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage cost centers, posting controls, and grouping by legal entity or function type."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} cost centers`}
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
                New Cost Center
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Cost Centers">
        <OrgDataTable
          data={items}
          columns={columns}
          grouping={grouping}
          search={{
            value: keyword,
            onChange: setKeyword,
            placeholder: 'Search code or name…',
          }}
          filters={tableFilters}
          toolbarEnd={
            <Select
              aria-label="Group cost centers"
              value={groupBy}
              onChange={(e) => {
                const val = e.target.value;
                updateSearch({ group: val === 'none' ? undefined : val }, true);
              }}
              className="h-8 w-full text-xs sm:w-40"
            >
              <option value="none">Group: None</option>
              <option value="legalEntityName">Group: Legal Entity</option>
              <option value="functionType">Group: Function Type</option>
            </Select>
          }
          formatGroupValue={(colId, value) => {
            if (colId === 'functionType' && typeof value === 'string') {
              const ft = functionTypeMap.get(value);
              return ft ? `${ft.financialStatementLine} · ${ft.displayName}` : value;
            }
            return String(value ?? 'Unassigned');
          }}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="Landmark"
          emptyTitle="No cost centers"
          emptyDescription="Create a cost center or adjust your legal entity / function filters."
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Cost Center' : 'Create Cost Center'}
        description="Assign legal entity, function type, and optional OU / responsible position."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        <FormField label="Legal Entity" required error={dialog.errors.legalEntityRefId}>
          <Select
            value={form.legalEntityRefId}
            disabled={isEditing}
            onChange={(e) =>
              dialog.setForm((f) => ({
                ...f,
                legalEntityRefId: e.target.value,
                parentRefId: '',
                orgUnitRefId: '',
                responsibleRefId: '',
              }))
            }
          >
            <option value="">Select legal entity…</option>
            {legalEntities.map((le) => (
              <option key={le.refId} value={le.refId}>
                {le.code} · {le.legalName}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Code"
            required
            error={dialog.errors.code}
            value={form.code}
            onChange={(value) => setField('code', value)}
            placeholder="CC-FIN-01"
          />
          <FormField label="Function Type" required error={dialog.errors.functionType}>
            <Select
              value={form.functionType}
              onChange={(e) => setField('functionType', e.target.value)}
            >
              <option value="">Select function…</option>
              {functionTypes.map((ft) => (
                <option key={ft.key} value={ft.key}>
                  {ft.displayName}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Parent Cost Center" error={dialog.errors.parentRefId}>
            <Select
              value={form.parentRefId}
              onChange={(e) => setField('parentRefId', e.target.value)}
            >
              <option value="">None (Root)</option>
              {sameEntityCostCenters.map((cc) => (
                <option key={cc.refId} value={cc.refId}>
                  {cc.code} · {cc.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Organization Unit" error={dialog.errors.orgUnitRefId}>
            <Select
              value={form.orgUnitRefId}
              onChange={(e) => setField('orgUnitRefId', e.target.value)}
            >
              <option value="">None</option>
              {(orgUnitsQuery.data?.items ?? []).map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Responsible Position" error={dialog.errors.responsibleRefId}>
          <Select
            value={form.responsibleRefId}
            onChange={(e) => setField('responsibleRefId', e.target.value)}
          >
            <option value="">None</option>
            {(positionsQuery.data ?? []).map((pos) => (
              <option key={pos.refId} value={pos.refId}>
                {pos.code} · {pos.title}
              </option>
            ))}
          </Select>
        </FormField>

        <OrgTextareaField
          label="Description"
          rows={2}
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
        />

        {!isEditing ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <OrgSwitchField
              label="Active"
              checked={form.isActive}
              onCheckedChange={(checked) => setField('isActive', checked)}
            />
            <OrgSwitchField
              label="Block Posting"
              checked={form.isPostingBlocked}
              onCheckedChange={(checked) => setField('isPostingBlocked', checked)}
            />
          </div>
        ) : null}
      </OrgFormDialog>

      <OrgDeleteDialog
        target={deleteTarget}
        entityLabel="Cost Center"
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}
