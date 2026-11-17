import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef, type GroupingState } from '@tanstack/react-table';
import { Lock, LockOpen, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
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
import type { CostCenterFunctionTypeResponse } from '@/core/api/generated/types/CostCenterFunctionTypeResponse';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import { createCostCenterBodySchema } from '@/core/api/generated/zod/costCenters/createCostCenterSchema';
import { updateCostCenterBodySchema } from '@/core/api/generated/zod/costCenters/updateCostCenterSchema';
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
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
  collectDescendantIds,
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

export default function CostCentersPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 20 });

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const functionFilter = search.functionType ?? '';
  const groupBy: 'none' | 'legalEntityName' | 'functionType' =
    search.group === 'legalEntityName' || search.group === 'functionType'
      ? search.group
      : 'none';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<CostCenterFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<CostCenterSummaryResponse | null>(null);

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

  const functionTypesQuery = useQuery(
    scopedQueryOptions(scope, getCostCenterFunctionTypesQueryOptions()),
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
    ...scopedQueryOptions(
      scope,
      getCostCenterQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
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
    enabled: Boolean(dialogOpen && form.legalEntityRefId),
  });

  const serverEditValues = useMemo<CostCenterFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      legalEntityRefId: d.legalEntityRefId,
      code: d.code,
      name: d.name,
      intlName: d.intlName,
      functionType: d.functionType.key,
      parentRefId: d.parent?.refId ?? '',
      orgUnitRefId: d.orgUnitRefId ?? '',
      responsibleRefId: d.responsibleRefId ?? '',
      description: d.description ?? '',
      isActive: d.isActive,
      isPostingBlocked: d.isPostingBlocked,
    };
  }, [editingRefId, editDetailQuery.data]);

  const linkPrefillRef = useRef<{ legalEntityRefId: string } | null>(null);
  const setFormFromDraft = useCallback((next: CostCenterFormState) => {
    const prefill = linkPrefillRef.current;
    if (prefill) {
      linkPrefillRef.current = null;
      setForm({ ...next, legalEntityRefId: prefill.legalEntityRefId });
      return;
    }
    setForm(next);
  }, []);

  const draft = useOrgAutoDraft<CostCenterFormState>({
    draftKey: 'cost-center',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setFormFromDraft,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved cost center draft restored from IndexedDB.',
  });

  // Support deep link from Legal Entity -> Create Cost Center
  useEffect(() => {
    if (search.action !== 'create') return;
    if (search.legalEntityRefId) {
      linkPrefillRef.current = { legalEntityRefId: search.legalEntityRefId };
    }
    setEditingRefId(null);
    setForm({
      ...INITIAL_FORM,
      legalEntityRefId: search.legalEntityRefId ?? '',
      functionType: functionTypesQuery.data?.[0]?.key ?? '',
    });
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, search.legalEntityRefId, functionTypesQuery.data, updateSearch]);

  const createMutation = useMutation({
    ...createCostCenterMutationOptions(),
    onSuccess: () => {
      toast.success('Cost center created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/cost-centers');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateCostCenterMutationOptions(),
    onSuccess: () => {
      toast.success('Cost center updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/cost-centers');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deleteCostCenterMutationOptions(),
    onSuccess: () => {
      toast.success('Cost center deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/organizations/cost-centers');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activateCostCenterMutationOptions(),
    onSuccess: () => {
      toast.success('Cost center activated');
      void invalidate('/api/v1/organizations/cost-centers');
    },
  });

  const deactivateMutation = useMutation({
    ...deactivateCostCenterMutationOptions(),
    onSuccess: () => {
      toast.success('Cost center deactivated');
      void invalidate('/api/v1/organizations/cost-centers');
    },
  });

  const blockMutation = useMutation({
    ...blockCostCenterPostingMutationOptions(),
    onSuccess: () => {
      toast.success('Posting blocked');
      void invalidate('/api/v1/organizations/cost-centers');
    },
  });

  const unblockMutation = useMutation({
    ...unblockCostCenterPostingMutationOptions(),
    onSuccess: () => {
      toast.success('Posting unblocked');
      void invalidate('/api/v1/organizations/cost-centers');
    },
  });

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: CostCenterSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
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
        functionType: form.functionType,
        parentRefId: emptyToNull(form.parentRefId),
        orgUnitRefId: emptyToNull(form.orgUnitRefId),
        responsibleRefId: emptyToNull(form.responsibleRefId),
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(updateCostCenterBodySchema, payload, [
        'code',
        'name',
        'intlName',
        'functionType',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const payload = {
        legalEntityRefId: form.legalEntityRefId,
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        functionType: form.functionType,
        parentRefId: emptyToNull(form.parentRefId),
        orgUnitRefId: emptyToNull(form.orgUnitRefId),
        responsibleRefId: emptyToNull(form.responsibleRefId),
        description: emptyToNull(form.description),
        isActive: form.isActive,
        isPostingBlocked: form.isPostingBlocked,
      };
      const res = validateWithZod(createCostCenterBodySchema, payload, [
        'legalEntityRefId',
        'code',
        'name',
        'intlName',
        'functionType',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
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
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Cost Center',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
          </div>
        ),
      },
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
            {row.original.isPostingBlocked ? (
              <StatusPill status="Blocked" />
            ) : null}
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Can I="update" a="CostCenter">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isPostingBlocked
                    ? unblockPosting({ path: { refId: row.original.refId } })
                    : blockPosting({ path: { refId: row.original.refId } })
                }
                title={row.original.isPostingBlocked ? 'Unblock posting' : 'Block posting'}
              >
                {row.original.isPostingBlocked ? (
                  <LockOpen className="size-3.5" />
                ) : (
                  <Lock className="size-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivateCostCenter({ path: { refId: row.original.refId } })
                    : activateCostCenter({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="CostCenter">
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
    [activateCostCenter, blockPosting, deactivateCostCenter, functionTypeMap, unblockPosting],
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
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} cost centers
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
            <Can I="create" a="CostCenter">
              <Button size="sm" onClick={openCreate}>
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
            <DialogTitle>{editingRefId ? 'Edit Cost Center' : 'Create Cost Center'}</DialogTitle>
            <DialogDescription>
              Assign legal entity, function type, and optional OU / responsible position.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Legal Entity" required error={errors.legalEntityRefId}>
              <Select
                value={form.legalEntityRefId}
                disabled={Boolean(editingRefId)}
                onChange={(e) =>
                  setForm((f) => ({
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
              <FormField label="Code" required error={errors.code}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="CC-FIN-01"
                />
              </FormField>
              <FormField label="Function Type" required error={errors.functionType}>
                <Select
                  value={form.functionType}
                  onChange={(e) => setForm((f) => ({ ...f, functionType: e.target.value }))}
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
              <FormField label="Name" required error={errors.name}>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Parent Cost Center" error={errors.parentRefId}>
                <Select
                  value={form.parentRefId}
                  onChange={(e) => setForm((f) => ({ ...f, parentRefId: e.target.value }))}
                >
                  <option value="">None (Root)</option>
                  {sameEntityCostCenters.map((cc) => (
                    <option key={cc.refId} value={cc.refId}>
                      {cc.code} · {cc.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Organization Unit" error={errors.orgUnitRefId}>
                <Select
                  value={form.orgUnitRefId}
                  onChange={(e) => setForm((f) => ({ ...f, orgUnitRefId: e.target.value }))}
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

            <FormField label="Responsible Position" error={errors.responsibleRefId}>
              <Select
                value={form.responsibleRefId}
                onChange={(e) => setForm((f) => ({ ...f, responsibleRefId: e.target.value }))}
              >
                <option value="">None</option>
                {(positionsQuery.data ?? []).map((pos) => (
                  <option key={pos.refId} value={pos.refId}>
                    {pos.code} · {pos.title}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </FormField>

            {!editingRefId ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                  <span className="text-xs font-medium">Active</span>
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                  <span className="text-xs font-medium">Block Posting</span>
                  <Switch
                    checked={form.isPostingBlocked}
                    onCheckedChange={(checked) =>
                      setForm((f) => ({ ...f, isPostingBlocked: checked }))
                    }
                  />
                </div>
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
        title="Delete Cost Center"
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
