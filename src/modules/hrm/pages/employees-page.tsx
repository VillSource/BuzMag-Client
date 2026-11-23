import { useCallback, useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Activity,
  Eye,
  Link2,
  Pencil,
  Plus,
  Power,
  Trash2,
  UserX,
} from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
import { activateEmployeeMutationOptions } from '@/core/api/generated/hooks/employees/useActivateEmployee';
import { deactivateEmployeeMutationOptions } from '@/core/api/generated/hooks/employees/useDeactivateEmployee';
import { deleteEmployeeMutationOptions } from '@/core/api/generated/hooks/employees/useDeleteEmployee';
import { searchEmployeesQueryOptions } from '@/core/api/generated/hooks/employees/useSearchEmployees';
import type { EmployeeDetailResponse } from '@/core/api/generated/types/EmployeeDetailResponse';
import type { EmployeeSummaryResponse } from '@/core/api/generated/types/EmployeeSummaryResponse';
import { scopedQueryOptions } from '@/core/api/scoped-query';
import {
  EMPLOYMENT_TYPE_SEED,
  formatSmartEnumDisplay,
  useEmployeeStatusLookup,
  useEmploymentTypeLookup,
  useLegalEntityLookupOptions,
  useOrgUnitLookupOptions,
  usePositionLookupOptions,
} from '@/core/components/lookups';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { clampGridPageSize, DataGrid, type DataGridFilter } from '@/core/components/ui/data-grid';
import { StatusPill, WorkspaceTableShell } from '@/core/components/ui/page-kit';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { formatDate, initials } from '@/core/utils/format';
import {
  BindUserAccountDialog,
  type EmployeeAccountBindTarget,
} from '@/modules/hrm/components/bind-user-account-dialog';
import {
  EmployeeStatusDialog,
  TerminateEmployeeDialog,
  type EmployeeActionTarget,
} from '@/modules/hrm/components/employee-action-dialogs';
import { EmployeeDetailSheet } from '@/modules/hrm/components/employee-detail-sheet';
import {
  EmployeeFormDialog,
  employeeSummaryToFormState,
  INITIAL_EMPLOYEE_FORM,
  type EmployeeFormState,
} from '@/modules/hrm/components/employee-form-dialog';
import {
  formatEmployeeIntlName,
  formatEmployeeName,
  HrmConfirmDialog,
  HrmCopyLinkButton,
  HrmHeaderMeta,
  HrmStatusBadge,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers, useHrmPage } from '@/modules/hrm/hooks/use-hrm-page';

const EMPTY_EMPLOYEES: EmployeeSummaryResponse[] = [];
const CASL_SUBJECT = 'Employee';
const API_PREFIX = '/api/v1/employee-directory/employees';

export default function EmployeesPage({ module, menu, search }: WorkspacePageProps) {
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
  } = useHrmPage('employees', { module, menu, search }, 15);
  const mutationHandlers = useHrmMutationHandlers(API_PREFIX);
  const language = scope.language as AppLanguage;

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const orgUnitFilter = search.orgUnitRefId ?? '';
  const positionFilter = search.positionRefId ?? '';
  const statusFilter = search.status ?? '';
  const employmentTypeFilter = search.employmentType ?? '';
  const hasUserAccountFilter = search.hasUserAccount ?? '';
  const isActiveFilter = search.isActive ?? '';
  const inspectRefId = search.inspectId ?? '';

  const [formOpen, setFormOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [formSeed, setFormSeed] = useState<EmployeeFormState | null>(null);
  const [hasCreateDraft, setHasCreateDraft] = useState(false);

  const [bindTarget, setBindTarget] = useState<EmployeeAccountBindTarget | null>(null);
  const [statusTarget, setStatusTarget] = useState<EmployeeActionTarget | null>(null);
  const [terminateTarget, setTerminateTarget] = useState<EmployeeActionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmployeeSummaryResponse | null>(null);

  const openCreate = useCallback(() => {
    setEditingRefId(null);
    setFormSeed({
      ...INITIAL_EMPLOYEE_FORM,
      legalEntityRefId: legalEntityFilter || '',
    });
    setFormOpen(true);
  }, [legalEntityFilter]);

  const openEditSummary = useCallback((item: EmployeeSummaryResponse) => {
    setEditingRefId(item.refId);
    setFormSeed(employeeSummaryToFormState(item));
    setFormOpen(true);
  }, []);

  const openEditDetail = useCallback((detail: EmployeeDetailResponse) => {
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

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchEmployeesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          OrgUnitRefId: orgUnitFilter || undefined,
          PositionRefId: positionFilter || undefined,
          Status: statusFilter || undefined,
          EmploymentType: employmentTypeFilter || undefined,
          HasUserAccount:
            hasUserAccountFilter === 'true'
              ? true
              : hasUserAccountFilter === 'false'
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
  );

  const legalEntitiesQuery = useLegalEntityLookupOptions();
  const orgUnitsQuery = useOrgUnitLookupOptions({
    legalEntityRefId: legalEntityFilter || undefined,
  });
  const positionsQuery = usePositionLookupOptions({
    legalEntityRefId: legalEntityFilter || undefined,
    orgUnitRefId: orgUnitFilter || undefined,
    activeOnly: false,
  });
  const employeeStatusLookup = useEmployeeStatusLookup();
  const employmentTypeLookup = useEmploymentTypeLookup();

  const items = listQuery.data?.items ?? EMPTY_EMPLOYEES;

  const userIds = useMemo(
    () => items.map((e) => e.userId).filter((id): id is string => Boolean(id)),
    [items],
  );
  const { usersById } = useResolveUsers(userIds);

  const legalEntityMap = useMemo(
    () => new Map(legalEntitiesQuery.items.map((le) => [le.refId, le])),
    [legalEntitiesQuery.items],
  );

  const activateMutation = useMutation({
    ...activateEmployeeMutationOptions(),
    ...mutationHandlers({ success: 'Employee activated', failure: 'Failed to activate employee' }),
  });

  const deactivateMutation = useMutation({
    ...deactivateEmployeeMutationOptions(),
    ...mutationHandlers({
      success: 'Employee deactivated',
      failure: 'Failed to deactivate employee',
    }),
  });

  const deleteMutation = useMutation({
    ...deleteEmployeeMutationOptions(),
    ...mutationHandlers(
      { success: 'Employee deleted', failure: 'Failed to delete employee' },
      () => {
        if (deleteTarget && inspectRefId === deleteTarget.refId) {
          updateSearch({ inspectId: undefined }, true);
        }
        setDeleteTarget(null);
      },
    ),
  });

  const { mutate: activateEmployee } = activateMutation;
  const { mutate: deactivateEmployee } = deactivateMutation;

  const columns = useMemo<ColumnDef<EmployeeSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'employeeCode',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.original.employeeCode}
          </span>
        ),
      },
      {
        accessorKey: 'firstName',
        header: 'Employee',
        cell: ({ row }) => {
          const emp = row.original;
          const fullName = formatEmployeeName(emp);
          const intlName = formatEmployeeIntlName(emp);
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar className="size-8 shrink-0">
                {emp.avatarUrl ? <AvatarImage src={emp.avatarUrl} alt={fullName} /> : null}
                <AvatarFallback className="text-[10px] font-semibold">
                  {initials(`${emp.firstName} ${emp.lastName}`) || 'EM'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate font-medium text-foreground">
                  {fullName}
                  {emp.nickname ? (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      ({emp.nickname})
                    </span>
                  ) : null}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {intlName} · {emp.workEmail}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'primaryPosition',
        header: 'Primary Position',
        cell: ({ row }) => {
          const pos = row.original.primaryPosition;
          if (!pos) {
            return <span className="text-xs text-muted-foreground">Unassigned</span>;
          }
          const le = legalEntityMap.get(row.original.legalEntityRefId);
          return (
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-foreground">
                <span className="font-mono">{pos.positionCode}</span> · {pos.positionTitle}
              </div>
              {le ? (
                <div className="truncate text-[11px] text-muted-foreground">
                  {le.code} · {le.legalName}
                </div>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: 'employmentType',
        header: 'Type',
        cell: ({ row }) => (
          <Badge variant="outline" className="normal-case tracking-normal">
            {formatSmartEnumDisplay(EMPLOYMENT_TYPE_SEED, row.original.employmentType)}
          </Badge>
        ),
      },
      {
        accessorKey: 'userId',
        header: 'Identity Account',
        cell: ({ row }) => {
          const emp = row.original;
          const user = emp.userId ? usersById[emp.userId] : null;
          if (emp.userId && user) {
            return (
              <div className="flex min-w-0 items-center gap-2">
                <Avatar className="size-6 shrink-0">
                  {user.imageUrl ? <AvatarImage src={user.imageUrl} alt={user.displayName} /> : null}
                  <AvatarFallback className="text-[9px]">{user.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-foreground">
                    {user.displayName}
                  </div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {user.email || user.userName}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <span className="text-xs text-muted-foreground">Unbound</span>
              <Can I="update" a={CASL_SUBJECT}>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-1.5 text-[11px] text-primary"
                  onClick={() =>
                    setBindTarget({
                      refId: emp.refId,
                      employeeCode: emp.employeeCode,
                      fullName: formatEmployeeName(emp),
                      workEmail: emp.workEmail,
                      userId: emp.userId,
                    })
                  }
                >
                  <Link2 className="size-3" />
                  Bind
                </Button>
              </Can>
            </div>
          );
        },
      },
      {
        accessorKey: 'hireDate',
        header: 'Hire Date',
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">
            {formatDate(row.original.hireDate, language)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1">
            <HrmStatusBadge status={row.original.status} kind="employee" />
            {!row.original.isActive ? <StatusPill status="Inactive" /> : null}
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const emp = row.original;
          const fullName = formatEmployeeName(emp);
          return (
            <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon-sm"
                title="View profile"
                onClick={() => updateSearch({ inspectId: emp.refId }, false)}
              >
                <Eye className="size-3.5" />
              </Button>
              <Can I="update" a={CASL_SUBJECT}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Edit employee"
                  onClick={() => openEditSummary(emp)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title={emp.userId ? 'Manage identity account binding' : 'Bind identity account'}
                  onClick={() =>
                    setBindTarget({
                      refId: emp.refId,
                      employeeCode: emp.employeeCode,
                      fullName,
                      workEmail: emp.workEmail,
                      userId: emp.userId,
                    })
                  }
                >
                  <Link2 className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Update status"
                  onClick={() =>
                    setStatusTarget({
                      refId: emp.refId,
                      employeeCode: emp.employeeCode,
                      fullName,
                      status: emp.status,
                    })
                  }
                >
                  <Activity className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title={emp.isActive ? 'Deactivate' : 'Activate'}
                  onClick={() =>
                    emp.isActive
                      ? deactivateEmployee({ path: { refId: emp.refId } })
                      : activateEmployee({ path: { refId: emp.refId } })
                  }
                >
                  <Power className="size-3.5" />
                </Button>
                {emp.status.toUpperCase() !== 'TERMINATED' ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Terminate employee"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setTerminateTarget({
                        refId: emp.refId,
                        employeeCode: emp.employeeCode,
                        fullName,
                        status: emp.status,
                      })
                    }
                  >
                    <UserX className="size-3.5" />
                  </Button>
                ) : null}
              </Can>
              <Can I="delete" a={CASL_SUBJECT}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Delete employee"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(emp)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </Can>
            </div>
          );
        },
      },
    ],
    [
      activateEmployee,
      deactivateEmployee,
      language,
      legalEntityMap,
      openEditSummary,
      updateSearch,
      usersById,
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
        id: 'status',
        label: 'statuses',
        value: statusFilter,
        onChange: (val) => applyFilterPatch({ status: val || undefined }),
        options: employeeStatusLookup.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-36',
      },
      {
        id: 'employmentType',
        label: 'types',
        value: employmentTypeFilter,
        onChange: (val) => applyFilterPatch({ employmentType: val || undefined }),
        options: employmentTypeLookup.options.map((o) => ({ label: o.label, value: o.value })),
        className: 'sm:w-36',
      },
      {
        id: 'hasUserAccount',
        label: 'account binding',
        value: hasUserAccountFilter,
        onChange: (val) => applyFilterPatch({ hasUserAccount: val || undefined }),
        options: [
          { label: 'Bound Account', value: 'true' },
          { label: 'Unbound', value: 'false' },
        ],
        className: 'sm:w-36',
      },
      {
        id: 'isActive',
        label: 'active state',
        value: isActiveFilter,
        onChange: (val) => applyFilterPatch({ isActive: val || undefined }),
        options: [
          { label: 'Active', value: 'true' },
          { label: 'Inactive', value: 'false' },
        ],
        className: 'sm:w-32',
      },
    ],
    [
      applyFilterPatch,
      employeeStatusLookup.options,
      employmentTypeFilter,
      employmentTypeLookup.options,
      hasUserAccountFilter,
      isActiveFilter,
      legalEntitiesQuery.options,
      legalEntityFilter,
      orgUnitFilter,
      orgUnitsQuery.options,
      positionFilter,
      positionsQuery.options,
      statusFilter,
    ],
  );

  return (
    <WorkspaceTableShell
      meta={
        <HrmHeaderMeta
          countLabel={`${String(listQuery.data?.totalCount ?? items.length)} employees`}
          hasCreateDraft={hasCreateDraft}
        />
      }
      actions={
        <>
          <HrmCopyLinkButton onClick={copyDeepLink} />
          <Can I="create" a={CASL_SUBJECT}>
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-3.5" />
              New Employee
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
          placeholder: 'Search code, name, email…',
        }}
        filters={tableFilters}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error as Error | null}
        onRetry={() => void listQuery.refetch()}
        emptyIcon="Users"
        emptyTitle="No employees found"
        emptyDescription="Add an employee profile or adjust your directory filters."
        onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}
        pagination={toGridPagination(listQuery.data)}
        getRowId={(row) => row.refId}
      />

      <EmployeeFormDialog
        scope={scope}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingRefId={editingRefId}
        initialSeed={formSeed}
        onDraftBadgeChange={setHasCreateDraft}
      />

      <EmployeeDetailSheet
        scope={scope}
        inspectRefId={inspectRefId}
        onClose={() => updateSearch({ inspectId: undefined }, true)}
        onCopyDeepLink={copyDeepLink}
        onEdit={openEditDetail}
        onBindAccount={(detail) =>
          setBindTarget({
            refId: detail.refId,
            employeeCode: detail.employeeCode,
            fullName: formatEmployeeName(detail),
            workEmail: detail.workEmail,
            userId: detail.userId,
          })
        }
        onChangeStatus={(detail) =>
          setStatusTarget({
            refId: detail.refId,
            employeeCode: detail.employeeCode,
            fullName: formatEmployeeName(detail),
            status: detail.status,
          })
        }
        onToggleActive={(detail) =>
          detail.isActive
            ? deactivateEmployee({ path: { refId: detail.refId } })
            : activateEmployee({ path: { refId: detail.refId } })
        }
        onTerminate={(detail) =>
          setTerminateTarget({
            refId: detail.refId,
            employeeCode: detail.employeeCode,
            fullName: formatEmployeeName(detail),
            status: detail.status,
          })
        }
      />

      <BindUserAccountDialog
        target={bindTarget}
        onClose={() => setBindTarget(null)}
      />

      <EmployeeStatusDialog
        target={statusTarget}
        onClose={() => setStatusTarget(null)}
      />

      <TerminateEmployeeDialog
        target={terminateTarget}
        onClose={() => setTerminateTarget(null)}
      />

      <HrmConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Employee"
        description={`Soft-delete "${deleteTarget ? formatEmployeeName(deleteTarget) : ''}" (${deleteTarget?.employeeCode ?? ''})?`}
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
