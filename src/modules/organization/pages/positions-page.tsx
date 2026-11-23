import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef, type GroupingState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { activatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useActivatePosition';
import { createPositionMutationOptions } from '@/core/api/generated/hooks/positions/useCreatePosition';
import { deactivatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeactivatePosition';
import { deletePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeletePosition';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionSubtreeQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionSubtree';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import { updatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useUpdatePosition';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { createPositionBodySchema } from '@/core/api/generated/zod/positions/createPositionSchema';
import { updatePositionBodySchema } from '@/core/api/generated/zod/positions/updatePositionSchema';
import {
  CostCenterSelect,
  JobGradeSelect,
  JobSelect,
  LegalEntitySelect,
  LookupSelect,
  OrgUnitSelect,
  useJobGradeLookupOptions,
  useJobLookupOptions,
  useLegalEntityLookupOptions,
  useOrgUnitLookupOptions,
} from '@/core/components/lookups';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { WorkspaceTableShell } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { PositionInspectSheet } from '@/modules/organization/components/inspect';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgFormDialog,
  OrgHeaderMeta,
  OrgRowActions,
  orgStatusColumn,
  OrgSwitchField,
  OrgTextareaField,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import {
  clampGridPageSize,
  DataGrid,
  type DataGridFilter,
} from '@/core/components/ui/data-grid';
import {
  ConfirmActionDialog,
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

interface PositionFormState {
  legalEntityRefId: string;
  orgUnitRefId: string;
  jobRefId: string;
  jobGradeRefId: string;
  costCenterRefId: string;
  reportsToRefId: string;
  code: string;
  title: string;
  intlTitle: string;
  headcount: string;
  isLeadership: boolean;
  isActive: boolean;
  description: string;
}

const INITIAL_FORM: PositionFormState = {
  legalEntityRefId: '',
  orgUnitRefId: '',
  jobRefId: '',
  jobGradeRefId: '',
  costCenterRefId: '',
  reportsToRefId: '',
  code: '',
  title: '',
  intlTitle: '',
  headcount: '1',
  isLeadership: false,
  isActive: true,
  description: '',
};

const EMPTY_POSITIONS: PositionSummaryResponse[] = [];
const EMPTY_GROUPING: GroupingState = [];
const CASL_SUBJECT = 'Position';
const API_PREFIX = '/api/v1/organizations/positions';
const UPDATE_REQUIRED = ['orgUnitRefId', 'jobRefId', 'jobGradeRefId', 'code', 'title', 'intlTitle'] as const;
const CREATE_REQUIRED = ['legalEntityRefId', 'orgUnitRefId', 'jobRefId', 'code', 'title', 'intlTitle'] as const;
const messages = orgCrudMessages('Position');

function collectSubordinateIds(
  rootId: string,
  positions: PositionSummaryResponse[],
): Set<string> {
  const blocked = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const pos of positions) {
      if (pos.reportsToRefId && blocked.has(pos.reportsToRefId) && !blocked.has(pos.refId)) {
        blocked.add(pos.refId);
        added = true;
      }
    }
  }
  return blocked;
}

function detailToFormState(detail: PositionDetailResponse): PositionFormState {
  return {
    legalEntityRefId: detail.legalEntityRefId,
    orgUnitRefId: detail.orgUnitRefId ?? '',
    jobRefId: detail.job.refId,
    jobGradeRefId: detail.jobGrade.refId,
    costCenterRefId: detail.costCenter?.refId ?? '',
    reportsToRefId: detail.reportsTo?.refId ?? '',
    code: detail.code,
    title: detail.title,
    intlTitle: detail.intlTitle,
    headcount: String(detail.headcount),
    isLeadership: detail.isLeadership,
    isActive: detail.isActive,
    description: detail.description ?? '',
  };
}

export default function PositionsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const {
    scope,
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
  const orgUnitFilter = search.orgUnitRefId ?? '';
  const inspectRefId = search.inspectId ?? '';
  const groupBy: 'none' | 'legalEntityName' | 'orgUnitRefId' =
    search.group === 'legalEntityName' || search.group === 'orgUnitRefId' ? search.group : 'none';

  const [deleteTarget, setDeleteTarget] = useState<Pick<
    PositionSummaryResponse,
    'refId' | 'code' | 'title'
  > | null>(null);
  const linkPrefillRef = useRef<{ legalEntityRefId?: string; orgUnitRefId?: string } | null>(null);

  const jobsQuery = useJobLookupOptions({ activeOnly: false });

  // Deep-link from Organization Units -> Create Position in same Legal Entity & OU
  const handleActionCreate = useCallback(
    (setForm: React.Dispatch<React.SetStateAction<PositionFormState>>) => {
      if (search.legalEntityRefId || search.orgUnitRefId) {
        linkPrefillRef.current = {
          legalEntityRefId: search.legalEntityRefId,
          orgUnitRefId: search.orgUnitRefId,
        };
      }
      setForm({
        ...INITIAL_FORM,
        legalEntityRefId: search.legalEntityRefId ?? '',
        orgUnitRefId: search.orgUnitRefId ?? '',
        jobRefId: jobsQuery.items[0]?.refId ?? '',
      });
    },
    [search.legalEntityRefId, search.orgUnitRefId, jobsQuery.items],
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
      searchPositionsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          OrgUnitRefId: orgUnitFilter || undefined,
        },
      }),
    ),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const subtreeQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionSubtreeQueryOptions({
        path: { refId: editingRefId ?? '' },
        query: { IncludeInactive: true },
      }),
    ),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  // Full positions in the form's OU/legal entity for same-OU + circular reporting check (max PageSize 100)
  const sameOuPositionsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
          OrgUnitRefId: form.orgUnitRefId || undefined,
        },
      }),
    ),
    enabled: Boolean(form.orgUnitRefId && dialog.dialogOpen),
  });

  const legalEntitiesQuery = useLegalEntityLookupOptions();

  const orgUnitsQuery = useOrgUnitLookupOptions({
    legalEntityRefId:
      (dialog.dialogOpen ? form.legalEntityRefId : legalEntityFilter) || undefined,
  });

  const gradesQuery = useJobGradeLookupOptions({ activeOnly: false });

  const serverEditValues = useMemo<PositionFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const setFormFromDraft = useCallback(
    (next: PositionFormState) => {
      const prefill = linkPrefillRef.current;
      if (prefill) {
        linkPrefillRef.current = null;
        dialog.setForm({
          ...next,
          ...(prefill.legalEntityRefId ? { legalEntityRefId: prefill.legalEntityRefId } : {}),
          ...(prefill.orgUnitRefId ? { orgUnitRefId: prefill.orgUnitRefId } : {}),
        });
        return;
      }
      dialog.setForm(next);
    },
    [dialog.setForm],
  );

  const draft = useOrgAutoDraft<PositionFormState>({
    draftKey: 'position',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: setFormFromDraft,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved position draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createPositionMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updatePositionMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deletePositionMutationOptions(),
    ...mutationHandlers(messages.remove),
    onSuccess: (_data, variables) => {
      mutationHandlers(messages.remove, () => {
        setDeleteTarget(null);
        if (inspectRefId && inspectRefId === variables.path.refId) {
          updateSearch({ inspectId: undefined }, true);
        }
      }).onSuccess();
    },
  });
  const activateMutation = useMutation({
    ...activatePositionMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivatePositionMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const blockedReportingIds = useMemo(() => {
    if (!editingRefId) return new Set<string>();
    const blocked = collectSubordinateIds(
      editingRefId,
      sameOuPositionsQuery.data?.items ?? EMPTY_POSITIONS,
    );
    for (const node of subtreeQuery.data ?? []) {
      blocked.add(node.refId);
    }
    return blocked;
  }, [editingRefId, sameOuPositionsQuery.data?.items, subtreeQuery.data]);

  // Direct reporting must be in the same OU and non-circular
  const validReportsToOptions = useMemo(() => {
    const pool = sameOuPositionsQuery.data?.items ?? EMPTY_POSITIONS;
    return pool.filter((pos) => {
      if (blockedReportingIds.has(pos.refId)) return false;
      if (form.orgUnitRefId) return pos.orgUnitRefId === form.orgUnitRefId;
      return true;
    });
  }, [form.orgUnitRefId, sameOuPositionsQuery.data?.items, blockedReportingIds]);

  const orgUnits = orgUnitsQuery.items;
  const orgUnitNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ou of orgUnits) {
      map.set(ou.refId, `${ou.code} · ${ou.name}`);
    }
    return map;
  }, [orgUnits]);

  const handleOpenEdit = useCallback(
    (item: PositionSummaryResponse) => {
      openEdit(item.refId, {
        legalEntityRefId: item.legalEntityRefId,
        orgUnitRefId: item.orgUnitRefId ?? '',
        jobRefId: jobsQuery.items.find((j) => j.code === item.jobCode)?.refId ?? '',
        jobGradeRefId: gradesQuery.items.find((g) => g.code === item.jobGradeCode)?.refId ?? '',
        costCenterRefId: '',
        reportsToRefId: item.reportsToRefId ?? '',
        code: item.code,
        title: item.title,
        intlTitle: item.intlTitle,
        headcount: String(item.headcount),
        isLeadership: item.isLeadership,
        isActive: item.isActive,
        description: '',
      });
    },
    [openEdit, jobsQuery.items, gradesQuery.items],
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.reportsToRefId && blockedReportingIds.has(form.reportsToRefId)) {
      return dialog.setErrors({ reportsToRefId: 'Circular reporting line is not allowed.' });
    }

    const numericHeadcount = Number(form.headcount);
    const common = {
      orgUnitRefId: form.orgUnitRefId,
      jobRefId: form.jobRefId,
      code: form.code.trim(),
      title: form.title.trim(),
      intlTitle: form.intlTitle.trim(),
      costCenterRefId: emptyToNull(form.costCenterRefId),
      reportsToRefId: emptyToNull(form.reportsToRefId),
      headcount: Number.isNaN(numericHeadcount) ? 1 : numericHeadcount,
      isLeadership: form.isLeadership,
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const res = validateWithZod(
        updatePositionBodySchema,
        { ...common, jobGradeRefId: form.jobGradeRefId },
        UPDATE_REQUIRED,
      );
      if (!res.success) return dialog.setErrors(res.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        createPositionBodySchema,
        {
          ...common,
          legalEntityRefId: form.legalEntityRefId,
          jobGradeRefId: emptyToNull(form.jobGradeRefId),
          isActive: form.isActive,
        },
        CREATE_REQUIRED,
      );
      if (!res.success) return dialog.setErrors(res.errors);
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_POSITIONS;
  const grouping = useMemo<GroupingState>(
    () => (groupBy === 'none' ? EMPTY_GROUPING : [groupBy]),
    [groupBy],
  );
  const { mutate: activatePosition } = activateMutation;
  const { mutate: deactivatePosition } = deactivateMutation;

  const columns = useMemo<ColumnDef<PositionSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      {
        accessorKey: 'title',
        header: 'Position',
        cell: ({ row }) => (
          <div>
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <span>{row.original.title}</span>
              {row.original.isLeadership ? (
                <Badge variant="secondary" className="text-[10px]">
                  Leadership
                </Badge>
              ) : null}
            </div>
            <div className="text-xs text-muted-foreground">
              {row.original.jobCode} · {row.original.jobGradeCode}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'legalEntityName',
        header: 'Legal Entity',
        cell: ({ row }) => <span className="text-xs">{row.original.legalEntityName}</span>,
      },
      {
        accessorKey: 'orgUnitRefId',
        header: 'Organization Unit',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.orgUnitRefId
              ? (orgUnitNameMap.get(row.original.orgUnitRefId) ?? row.original.orgUnitRefId)
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'headcount',
        header: 'Headcount',
        cell: ({ row }) => (
          <Badge variant="outline" className="tabular">
            {String(row.original.headcount)}
            {Number(row.original.headcount) > 1 ? ' (Pool)' : ''}
          </Badge>
        ),
      },
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <OrgRowActions
          subject={CASL_SUBJECT}
          isActive={item.isActive}
          onEdit={() => handleOpenEdit(item)}
          onToggleActive={() =>
            item.isActive
              ? deactivatePosition({ path: { refId: item.refId } })
              : activatePosition({ path: { refId: item.refId } })
          }
          onDelete={() => setDeleteTarget(item)}
        />
      )),
    ],
    [activatePosition, deactivatePosition, handleOpenEdit, orgUnitNameMap],
  );

  const legalEntities = legalEntitiesQuery.items;

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'legalEntity',
        label: 'legal entities',
        value: legalEntityFilter,
        onChange: (val) =>
          applyFilterPatch({
            legalEntityRefId: val || undefined,
            orgUnitRefId: undefined,
          }),
        options: (legalEntities ?? []).map((le) => ({
          label: `${le.code} · ${le.legalName}`,
          value: le.refId,
        })),
        className: 'sm:w-40',
      },
      {
        id: 'orgUnit',
        label: 'OUs',
        value: orgUnitFilter,
        onChange: (val) => applyFilterPatch({ orgUnitRefId: val || undefined }),
        options: orgUnits.map((ou) => ({
          label: `${ou.code} · ${ou.name}`,
          value: ou.refId,
        })),
        className: 'sm:w-40',
      },
    ],
    [legalEntityFilter, legalEntities, orgUnitFilter, orgUnits, applyFilterPatch],
  );

  return (
    <WorkspaceTableShell
      meta={
        <OrgHeaderMeta
          countLabel={`${String(listQuery.data?.totalCount ?? items.length)} positions`}
          hasCreateDraft={draft.hasCreateDraft}
        />
      }
      actions={
        <>
          <OrgCopyLinkButton onClick={copyDeepLink} />
          <Can I="create" a={CASL_SUBJECT}>
            <Button size="sm" onClick={dialog.openCreate}>
              <Plus className="size-3.5" />
              New Position
            </Button>
          </Can>
        </>
      }
    >
      <DataGrid
        fillViewport
        data={items}
        columns={columns}
        grouping={grouping}
        search={{
          value: keyword,
          onChange: setKeyword,
          placeholder: 'Search code or title…',
        }}
        filters={tableFilters}
        toolbarEnd={
          <Select
            aria-label="Group positions"
            value={groupBy}
            onChange={(e) => {
              const val = e.target.value;
              updateSearch({ group: val === 'none' ? undefined : val }, true);
            }}
            className="h-8 w-full text-xs sm:w-40"
          >
            <option value="none">Group: None</option>
            <option value="legalEntityName">Group: Legal Entity</option>
            <option value="orgUnitRefId">Group: Org Unit</option>
          </Select>
        }
        formatGroupValue={(colId, value) => {
          if (colId === 'orgUnitRefId') {
            if (
              typeof value === 'string' &&
              value.length > 0 &&
              value !== 'null' &&
              value !== 'undefined'
            ) {
              return orgUnitNameMap.get(value) ?? value;
            }
            return 'Unassigned';
          }
          return String(value ?? 'Unassigned');
        }}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error as Error | null}
        onRetry={() => void listQuery.refetch()}
        emptyIcon="UserCheck"
        emptyTitle="No positions"
        emptyDescription="Create a position or adjust your legal entity / organization unit filters."
        onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}
        pagination={toGridPagination(listQuery.data)}
        getRowId={(row) => row.refId}
      />

      <PositionInspectSheet
        scope={scope}
        inspectRefId={inspectRefId}
        onClose={() => updateSearch({ inspectId: undefined }, true)}
        onCopyDeepLink={copyDeepLink}
        ouNameMap={orgUnitNameMap}
        onInspectOu={(refId) =>
          void navigate({
            to: '/$moduleId/$menuId',
            params: { moduleId: 'organization', menuId: 'organization-units' },
            search: { section: 'common', inspectId: refId },
          })
        }
        onInspectPosition={(refId) => updateSearch({ inspectId: refId }, false)}
        showJsonPayload
        actions={{
          onEdit: (detail) => openEdit(detail.refId, detailToFormState(detail)),
          onToggleActive: (refId, currentlyActive) =>
            currentlyActive
              ? deactivatePosition({ path: { refId } })
              : activatePosition({ path: { refId } }),
          onDelete: (detail) => setDeleteTarget(detail),
        }}
      />

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Position' : 'Create Position'}
        description="Direct reporting is constrained to non-circular positions within the same Organization Unit."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Legal Entity" required error={dialog.errors.legalEntityRefId}>
            <LegalEntitySelect
              value={form.legalEntityRefId}
              disabled={isEditing}
              onValueChange={(val) =>
                dialog.setForm((f) => ({
                  ...f,
                  legalEntityRefId: val,
                  orgUnitRefId: '',
                  costCenterRefId: '',
                  reportsToRefId: '',
                }))
              }
            />
          </FormField>

          <FormField label="Organization Unit" required error={dialog.errors.orgUnitRefId}>
            <OrgUnitSelect
              value={form.orgUnitRefId}
              legalEntityRefId={form.legalEntityRefId || undefined}
              emptyLabel="Select OU…"
              onValueChange={(val) =>
                dialog.setForm((f) => ({
                  ...f,
                  orgUnitRefId: val,
                  reportsToRefId: '',
                }))
              }
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Code"
            required
            error={dialog.errors.code}
            value={form.code}
            onChange={(value) => setField('code', value)}
            placeholder="POS-ENG-01"
          />
          <OrgTextField
            label="Headcount"
            required
            type="number"
            min={1}
            error={dialog.errors.headcount}
            value={form.headcount}
            onChange={(value) => setField('headcount', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Title"
            required
            error={dialog.errors.title}
            value={form.title}
            onChange={(value) => setField('title', value)}
          />
          <OrgTextField
            label="International Title"
            required
            error={dialog.errors.intlTitle}
            value={form.intlTitle}
            onChange={(value) => setField('intlTitle', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Job" required error={dialog.errors.jobRefId}>
            <JobSelect
              value={form.jobRefId}
              activeOnly={false}
              emptyLabel="Select job…"
              onValueChange={(val) => setField('jobRefId', val)}
            />
          </FormField>
          <FormField label="Job Grade" required={isEditing} error={dialog.errors.jobGradeRefId}>
            <JobGradeSelect
              value={form.jobGradeRefId}
              activeOnly={false}
              emptyLabel="Use job default"
              onValueChange={(val) => setField('jobGradeRefId', val)}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Reports To (Same OU)"
            error={dialog.errors.reportsToRefId}
            hint="Only non-circular positions in the same OU."
          >
            <LookupSelect
              value={form.reportsToRefId}
              disabled={!form.orgUnitRefId}
              isLoading={sameOuPositionsQuery.isLoading}
              emptyLabel="None (Top-level)"
              options={validReportsToOptions.map((pos) => ({
                value: pos.refId,
                label: `${pos.code} · ${pos.title}`,
              }))}
              onValueChange={(val) => setField('reportsToRefId', val)}
            />
          </FormField>
          <FormField label="Cost Center" error={dialog.errors.costCenterRefId}>
            <CostCenterSelect
              value={form.costCenterRefId}
              legalEntityRefId={form.legalEntityRefId || undefined}
              enabled={Boolean(form.legalEntityRefId && dialog.dialogOpen)}
              disabled={!form.legalEntityRefId}
              emptyLabel="Inherit from OU"
              onValueChange={(val) => setField('costCenterRefId', val)}
            />
          </FormField>
        </div>

        <OrgTextareaField
          label="Description"
          rows={2}
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
        />

        <div className="grid gap-2 sm:grid-cols-2">
          <OrgSwitchField
            label="Leadership Position"
            checked={form.isLeadership}
            onCheckedChange={(checked) => setField('isLeadership', checked)}
          />
          {!isEditing ? (
            <OrgSwitchField
              label="Active"
              checked={form.isActive}
              onCheckedChange={(checked) => setField('isActive', checked)}
            />
          ) : null}
        </div>
      </OrgFormDialog>

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Position"
        description={`Delete "${deleteTarget?.title ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </WorkspaceTableShell>
  );
}
