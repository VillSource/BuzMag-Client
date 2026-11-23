import { useCallback, useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Eye,
  Link2,
  Pencil,
  Plus,
  PowerOff,
  Star,
  Trash2,
} from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
import { deleteEmploymentMutationOptions } from '@/core/api/generated/hooks/employments/useDeleteEmployment';
import { searchEmploymentsQueryOptions } from '@/core/api/generated/hooks/employments/useSearchEmployments';
import { setPrimaryEmploymentMutationOptions } from '@/core/api/generated/hooks/employments/useSetPrimaryEmployment';
import type { EmploymentDetailResponse } from '@/core/api/generated/types/EmploymentDetailResponse';
import type { EmploymentSummaryResponse } from '@/core/api/generated/types/EmploymentSummaryResponse';
import { scopedQueryOptions } from '@/core/api/scoped-query';
import {
  EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
  EmployeeLookupSelect,
  formatSmartEnumDisplay,
  useEmploymentAssignmentTypeLookup,
  useLegalEntityLookupOptions,
  useOrgUnitLookupOptions,
  usePositionLookupOptions,
} from '@/core/components/lookups';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { clampGridPageSize, DataGrid, type DataGridFilter } from '@/core/components/ui/data-grid';
import { StatusPill, WorkspaceTableShell } from '@/core/components/ui/page-kit';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { formatDate } from '@/core/utils/format';
import {
  EndEmploymentDialog,
  MapEmploymentContractDialog,
  type EndEmploymentTarget,
  type MapEmploymentContractTarget,
} from '@/modules/hrm/components/employment-action-dialogs';
import { EmploymentDetailView } from '@/modules/hrm/components/employment-detail-view';
import {
  EmploymentFormDialog,
  employmentSummaryToFormState,
  INITIAL_EMPLOYMENT_FORM,
  type EmploymentFormState,
} from '@/modules/hrm/components/employment-form-dialog';
import {
  HrmConfirmDialog,
  HrmCopyLinkButton,
  HrmHeaderMeta,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers, useHrmPage } from '@/modules/hrm/hooks/use-hrm-page';

const EMPTY_EMPLOYMENTS: EmploymentSummaryResponse[] = [];
const CASL_SUBJECT = 'Employment';

export default function EmploymentsPage({ module, menu, search }: WorkspacePageProps) {
  const {
    scope,
    updateSearch,
    applyFilterPatch,
    toGridPagination,
    copyDeepLink,
    pageNumber,
    pageSize,
    keyword,
    setKeyword,
  } = useHrmPage('employments', { module, menu, search }, 15);
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);
  const language = scope.language as AppLanguage;

  const employeeFilter = search.employeeRefId ?? '';
  const legalEntityFilter = search.legalEntityRefId ?? '';
  const orgUnitFilter = search.orgUnitRefId ?? '';
  const positionFilter = search.positionRefId ?? '';
  const assignmentTypeFilter = search.assignmentType ?? '';
  const isPrimaryFilter = search.isPrimary ?? '';
  const isActiveFilter = search.isActive ?? '';
  const inspectRefId = search.inspectId ?? '';

  const [formOpen, setFormOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [formSeed, setFormSeed] = useState<EmploymentFormState | null>(null);
  const [hasCreateDraft, setHasCreateDraft] = useState(false);

  const [endTarget, setEndTarget] = useState<EndEmploymentTarget | null>(null);
  const [mapTarget, setMapTarget] = useState<MapEmploymentContractTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    refId: string;
    employeeFullName: string;
    positionTitle: string;
  } | null>(null);

  const openCreate = useCallback(() => {
    setEditingRefId(null);
    setFormSeed({
      ...INITIAL_EMPLOYMENT_FORM,
      employeeRefId: employeeFilter || '',
    });
    setFormOpen(true);
  }, [employeeFilter]);

  const openEditSummary = useCallback((item: EmploymentSummaryResponse) => {
    setEditingRefId(item.refId);
    setFormSeed(employmentSummaryToFormState(item));
    setFormOpen(true);
  }, []);

  const openEditDetail = useCallback((detail: EmploymentDetailResponse) => {
    setEditingRefId(detail.refId);
    setFormSeed(null);
    setFormOpen(true);
  }, []);

  useEffect(() => {
    if (search.action === 'create') {
      openCreate();
      updateSearch({ action: undefined }, true);
    }
  }, [search.action, openCreate, updateSearch]);

  const listQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchEmploymentsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          EmployeeRefId: employeeFilter || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          OrgUnitRefId: orgUnitFilter || undefined,
          PositionRefId: positionFilter || undefined,
          AssignmentType: assignmentTypeFilter || undefined,
          IsPrimary:
            isPrimaryFilter === 'true'
              ? true
              : isPrimaryFilter === 'false'
                ? false
                : undefined,
          IsActive:
            isActiveFilter === 'true'
              ? true
              : isActiveFilter === 'false'
                ? false
                : undefined,
        },
      }),
    ),
    enabled: !inspectRefId,
  });

  const legalEntitiesQuery = useLegalEntityLookupOptions();
  const orgUnitsQuery = useOrgUnitLookupOptions({
    legalEntityRefId: legalEntityFilter || undefined,
  });
  const positionsQuery = usePositionLookupOptions({
    legalEntityRefId: legalEntityFilter || undefined,
    orgUnitRefId: orgUnitFilter || undefined,
    activeOnly: false,
  });
  const assignmentTypeLookup = useEmploymentAssignmentTypeLookup();

  const legalEntityMap = useMemo(
    () => new Map(legalEntitiesQuery.items.map((le) => [le.refId, `${le.code} · ${le.legalName}`])),
    [legalEntitiesQuery.items],
  );
  const orgUnitMap = useMemo(
    () => new Map(orgUnitsQuery.items.map((ou) => [ou.refId, `${ou.code} · ${ou.name}`])),
    [orgUnitsQuery.items],
  );

  const setPrimaryMutation = useMutation({
    ...setPrimaryEmploymentMutationOptions(),
    ...mutationHandlers({
      success: 'Employment promoted to primary',
      failure: 'Failed to set primary employment',
    }),
  });

  const deleteMutation = useMutation({
    ...deleteEmploymentMutationOptions(),
    ...mutationHandlers(
      { success: 'Employment deleted', failure: 'Failed to delete employment' },
      () => {
        if (deleteTarget && inspectRefId === deleteTarget.refId) {
          updateSearch({ inspectId: undefined }, true);
        }
        setDeleteTarget(null);
      },
    ),
  });

  const { mutate: setPrimaryEmployment } = setPrimaryMutation;
  const items = listQuery.data?.items ?? EMPTY_EMPLOYMENTS;

  const columns = useMemo<ColumnDef<EmploymentSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'employeeFullName',
        header: 'Employee',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium text-foreground">
              {row.original.employeeFullName}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              <span className="font-mono">{row.original.employeeCode}</span> ·{' '}
              {row.original.employeeInternationalFullName}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'positionTitle',
        header: 'Position & Org Unit',
        cell: ({ row }) => {
          const ouLabel = orgUnitMap.get(row.original.orgUnitRefId);
          const leLabel = legalEntityMap.get(row.original.legalEntityRefId);
          return (
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-foreground">
                <span className="font-mono">{row.original.positionCode}</span> ·{' '}
                {row.original.positionTitle}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {[ouLabel, leLabel].filter(Boolean).join(' · ') || row.original.orgUnitRefId}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'assignmentType',
        header: 'Assignment',
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="normal-case tracking-normal">
              {formatSmartEnumDisplay(
                EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
                row.original.assignmentType,
              )}
            </Badge>
            {row.original.isPrimary ? (
              <Badge variant="default" className="normal-case tracking-normal">
                Primary
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'ftePercentage',
        header: 'FTE',
        cell: ({ row }) => (
          <span className="text-xs font-medium tabular text-foreground">
            {String(row.original.ftePercentage)}%
          </span>
        ),
      },
      {
        accessorKey: 'effectiveFrom',
        header: 'Effective Window',
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">
            {formatDate(row.original.effectiveFrom, language)} →{' '}
            {row.original.effectiveTo ? formatDate(row.original.effectiveTo, language) : 'Present'}
          </span>
        ),
      },
      {
        accessorKey: 'activeContractNumber',
        header: 'Active Contract',
        cell: ({ row }) =>
          row.original.activeContractNumber ? (
            <Badge variant="secondary" className="font-mono text-[11px]">
              {row.original.activeContractNumber}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">None</span>
          ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => <StatusPill status={row.original.isActive ? 'Active' : 'Inactive'} />,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const emp = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Drill down & manage contracts"
                onClick={() => updateSearch({ inspectId: emp.refId }, false)}
              >
                <Eye className="size-3.5" />
              </Button>
              <Can I="update" a={CASL_SUBJECT}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Edit employment"
                  onClick={() => openEditSummary(emp)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                {!emp.isPrimary && emp.isActive ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Promote to Primary"
                    onClick={() => setPrimaryEmployment({ path: { refId: emp.refId } })}
                  >
                    <Star className="size-3.5" />
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Map contract"
                  onClick={() =>
                    setMapTarget({
                      employmentRefId: emp.refId,
                      employeeRefId: emp.employeeRefId,
                      employeeFullName: emp.employeeFullName,
                      currentContractRefId: emp.activeContractRefId,
                    })
                  }
                >
                  <Link2 className="size-3.5" />
                </Button>
                {emp.isActive ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="End employment"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setEndTarget({
                        refId: emp.refId,
                        employeeFullName: emp.employeeFullName,
                        positionTitle: emp.positionTitle,
                      })
                    }
                  >
                    <PowerOff className="size-3.5" />
                  </Button>
                ) : null}
              </Can>
              <Can I="delete" a={CASL_SUBJECT}>
                {!emp.isActive ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete ended employment"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setDeleteTarget({
                        refId: emp.refId,
                        employeeFullName: emp.employeeFullName,
                        positionTitle: emp.positionTitle,
                      })
                    }
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                ) : null}
              </Can>
            </div>
          );
        },
      },
    ],
    [
      language,
      legalEntityMap,
      openEditSummary,
      orgUnitMap,
      setPrimaryEmployment,
      updateSearch,
    ],
  );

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
            positionRefId: undefined,
          }),
        options: legalEntitiesQuery.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-44',
      },
      {
        id: 'orgUnit',
        label: 'org units',
        value: orgUnitFilter,
        onChange: (val) =>
          applyFilterPatch({
            orgUnitRefId: val || undefined,
            positionRefId: undefined,
          }),
        options: orgUnitsQuery.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-40',
      },
      {
        id: 'position',
        label: 'positions',
        value: positionFilter,
        onChange: (val) => applyFilterPatch({ positionRefId: val || undefined }),
        options: positionsQuery.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-40',
      },
      {
        id: 'assignmentType',
        label: 'assignments',
        value: assignmentTypeFilter,
        onChange: (val) => applyFilterPatch({ assignmentType: val || undefined }),
        options: assignmentTypeLookup.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-36',
      },
      {
        id: 'isPrimary',
        label: 'primary state',
        value: isPrimaryFilter,
        onChange: (val) => applyFilterPatch({ isPrimary: val || undefined }),
        options: [
          { label: 'Primary Only', value: 'true' },
          { label: 'Non-Primary', value: 'false' },
        ],
        className: 'sm:w-32',
      },
      {
        id: 'isActive',
        label: 'status',
        value: isActiveFilter,
        onChange: (val) => applyFilterPatch({ isActive: val || undefined }),
        options: [
          { label: 'Active', value: 'true' },
          { label: 'Ended / Inactive', value: 'false' },
        ],
        className: 'sm:w-36',
      },
    ],
    [
      applyFilterPatch,
      assignmentTypeFilter,
      assignmentTypeLookup.options,
      isActiveFilter,
      isPrimaryFilter,
      legalEntitiesQuery.options,
      legalEntityFilter,
      orgUnitFilter,
      orgUnitsQuery.options,
      positionFilter,
      positionsQuery.options,
    ],
  );

  return (
    <>
      {inspectRefId ? (
        <EmploymentDetailView
          scope={scope}
          refId={inspectRefId}
          onBack={() => updateSearch({ inspectId: undefined }, true)}
          onCopyDeepLink={copyDeepLink}
          onEditEmployment={openEditDetail}
          onSetPrimary={(detail) => setPrimaryEmployment({ path: { refId: detail.refId } })}
          onEndEmployment={(detail) =>
            setEndTarget({
              refId: detail.refId,
              employeeFullName: detail.employeeFullName,
              positionTitle: detail.positionTitle,
            })
          }
          onMapContract={(detail) =>
            setMapTarget({
              employmentRefId: detail.refId,
              employeeRefId: detail.employeeRefId,
              employeeFullName: detail.employeeFullName,
              currentContractRefId: detail.activeContract?.refId ?? null,
            })
          }
          onDeleteEmployment={(detail) =>
            setDeleteTarget({
              refId: detail.refId,
              employeeFullName: detail.employeeFullName,
              positionTitle: detail.positionTitle,
            })
          }
        />
      ) : (
        <WorkspaceTableShell
          meta={
            <HrmHeaderMeta
              countLabel={`${String(listQuery.data?.totalCount ?? items.length)} employments`}
              hasCreateDraft={hasCreateDraft}
            />
          }
          actions={
            <>
              <HrmCopyLinkButton onClick={copyDeepLink} />
              <Can I="create" a={CASL_SUBJECT}>
                <Button size="sm" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  Assign Employment
                </Button>
              </Can>
            </>
          }
        >
          <DataGrid
            fillViewport
            data={items}
            columns={columns}
            search={{
              value: keyword,
              onChange: setKeyword,
              placeholder: 'Search employee or position…',
            }}
            filters={tableFilters}
            toolbarEnd={
              <div className="w-full sm:w-56">
                <EmployeeLookupSelect
                  aria-label="Filter by employee"
                  value={employeeFilter}
                  activeOnly={false}
                  placeholder="All employees…"
                  triggerClassName="h-8 text-xs"
                  onValueChange={(val) => applyFilterPatch({ employeeRefId: val || undefined })}
                />
              </div>
            }
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            error={listQuery.error as Error | null}
            onRetry={() => void listQuery.refetch()}
            emptyIcon="BriefcaseBusiness"
            emptyTitle="No employments found"
            emptyDescription="Assign an employee to an organizational position or adjust your filters."
            onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}
            pagination={toGridPagination(listQuery.data)}
            getRowId={(row) => row.refId}
          />
        </WorkspaceTableShell>
      )}

      <EmploymentFormDialog
        scope={scope}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingRefId={editingRefId}
        initialSeed={formSeed}
        onDraftBadgeChange={setHasCreateDraft}
      />

      <EndEmploymentDialog
        target={endTarget}
        onClose={() => setEndTarget(null)}
      />

      <MapEmploymentContractDialog
        scope={scope}
        target={mapTarget}
        onClose={() => setMapTarget(null)}
      />

      <HrmConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Ended Employment"
        description={`Soft-delete ended employment "${deleteTarget?.positionTitle ?? ''}" for ${deleteTarget?.employeeFullName ?? ''}?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </>
  );
}
