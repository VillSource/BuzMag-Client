import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  FilePlus2,
  Link2,
  Pencil,
  PowerOff,
  RefreshCw,
  RotateCw,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
import { deleteContractMutationOptions } from '@/core/api/generated/hooks/contracts/useDeleteContract';
import { getEmploymentContractsQueryOptions } from '@/core/api/generated/hooks/contracts/useGetEmploymentContracts';
import { getEmploymentQueryOptions } from '@/core/api/generated/hooks/employments/useGetEmployment';
import type { ContractSummaryResponse } from '@/core/api/generated/types/ContractSummaryResponse';
import type { EmploymentDetailResponse } from '@/core/api/generated/types/EmploymentDetailResponse';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  CONTRACT_TYPE_SEED,
  EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
  formatSmartEnumDisplay,
  PAY_FREQUENCY_SEED,
  useLegalEntityLookupOptions,
  useOrgUnitLookupOptions,
} from '@/core/components/lookups';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { DataGrid } from '@/core/components/ui/data-grid';
import {
  EmptyState,
  InfoRow,
  PageHeader,
  PageShell,
  Panel,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { Skeleton } from '@/core/components/ui/skeleton';
import { Switch } from '@/core/components/ui/switch';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { formatCurrency, formatDate } from '@/core/utils/format';
import {
  ActivateContractDialog,
  ContractDetailSheet,
  TerminateContractDialog,
  type ContractActionTarget,
} from '@/modules/hrm/components/contract-action-dialogs';
import {
  ContractFormDialog,
  type ContractDialogMode,
} from '@/modules/hrm/components/contract-form-dialog';
import {
  HrmConfirmDialog,
  HrmCopyLinkButton,
  HrmStatusBadge,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers } from '@/modules/hrm/hooks/use-hrm-page';

const EMPTY_CONTRACTS: ContractSummaryResponse[] = [];

export function EmploymentDetailView({
  scope,
  refId,
  onBack,
  onCopyDeepLink,
  onEditEmployment,
  onSetPrimary,
  onEndEmployment,
  onMapContract,
  onDeleteEmployment,
}: {
  scope: TenantQueryScope;
  refId: string;
  onBack: () => void;
  onCopyDeepLink: () => void;
  onEditEmployment: (detail: EmploymentDetailResponse) => void;
  onSetPrimary: (detail: EmploymentDetailResponse) => void;
  onEndEmployment: (detail: EmploymentDetailResponse) => void;
  onMapContract: (detail: EmploymentDetailResponse) => void;
  onDeleteEmployment: (detail: EmploymentDetailResponse) => void;
}) {
  const navigate = useNavigate();
  const language = scope.language as AppLanguage;
  const [activeContractsOnly, setActiveContractsOnly] = useState(false);

  const [contractFormOpen, setContractFormOpen] = useState(false);
  const [contractMode, setContractMode] = useState<ContractDialogMode>('create');
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [inspectContractId, setInspectContractId] = useState<string | null>(null);
  const [activateTarget, setActivateTarget] = useState<ContractActionTarget | null>(null);
  const [terminateTarget, setTerminateTarget] = useState<ContractActionTarget | null>(null);
  const [deleteContractTarget, setDeleteContractTarget] = useState<ContractSummaryResponse | null>(null);

  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/contracts',
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getEmploymentQueryOptions({ path: { refId } })),
    enabled: Boolean(refId),
  });

  const contractsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getEmploymentContractsQueryOptions({
        path: { employmentRefId: refId },
        query: { activeOnly: activeContractsOnly },
      }),
    ),
    enabled: Boolean(refId),
  });

  const detail = detailQuery.data;

  const { items: legalEntities } = useLegalEntityLookupOptions({ enabled: Boolean(detail) });
  const { items: orgUnits } = useOrgUnitLookupOptions({
    legalEntityRefId: detail?.legalEntityRefId,
    enabled: Boolean(detail?.legalEntityRefId),
  });

  const legalEntityLabel = useMemo(() => {
    if (!detail) return '—';
    const le = legalEntities.find((item) => item.refId === detail.legalEntityRefId);
    return le ? `${le.code} · ${le.legalName}` : detail.legalEntityRefId;
  }, [detail, legalEntities]);

  const orgUnitLabel = useMemo(() => {
    if (!detail) return '—';
    const ou = orgUnits.find((item) => item.refId === detail.orgUnitRefId);
    return ou ? `${ou.code} · ${ou.name}` : detail.orgUnitRefId;
  }, [detail, orgUnits]);

  const userIds = useMemo(() => (detail?.userId ? [detail.userId] : []), [detail?.userId]);
  const { usersById } = useResolveUsers(userIds);
  const boundUser = detail?.userId ? usersById[detail.userId] : null;

  const deleteContractMutation = useMutation({
    ...deleteContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract deleted', failure: 'Failed to delete contract' },
      () => setDeleteContractTarget(null),
    ),
  });

  const openCreateContract = () => {
    setContractMode('create');
    setTargetContractId(null);
    setContractFormOpen(true);
  };

  const openEditContract = (contractRefId: string) => {
    setContractMode('edit');
    setTargetContractId(contractRefId);
    setContractFormOpen(true);
  };

  const openRenewContract = (contractRefId: string) => {
    setContractMode('renew');
    setTargetContractId(contractRefId);
    setContractFormOpen(true);
  };

  const contracts = contractsQuery.data ?? EMPTY_CONTRACTS;

  const contractColumns = useMemo<ColumnDef<ContractSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'contractNumber',
        header: 'Contract #',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.original.contractNumber}
          </span>
        ),
      },
      {
        accessorKey: 'contractType',
        header: 'Type',
        cell: ({ row }) => (
          <Badge variant="outline" className="normal-case tracking-normal">
            {formatSmartEnumDisplay(CONTRACT_TYPE_SEED, row.original.contractType)}
          </Badge>
        ),
      },
      {
        accessorKey: 'startDate',
        header: 'Term',
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">
            {formatDate(row.original.startDate, language)} →{' '}
            {row.original.endDate ? formatDate(row.original.endDate, language) : 'Open-ended'}
          </span>
        ),
      },
      {
        accessorKey: 'baseSalary',
        header: 'Compensation',
        cell: ({ row }) => {
          const c = row.original;
          if (c.baseSalary === null) {
            return <span className="text-xs text-muted-foreground">—</span>;
          }
          return (
            <span className="text-xs font-medium tabular text-foreground">
              {formatCurrency(Number(c.baseSalary), language, c.currency || 'THB')}{' '}
              <span className="text-muted-foreground font-normal">
                / {formatSmartEnumDisplay(PAY_FREQUENCY_SEED, c.payFrequency)}
              </span>
            </span>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <HrmStatusBadge status={row.original.status} kind="contract" />
            {!row.original.isActive ? <StatusPill status="Inactive" /> : null}
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const c = row.original;
          const upperStatus = c.status.toUpperCase();
          const canActivate = upperStatus === 'DRAFT' || upperStatus === 'EXPIRED';
          const canRenew = upperStatus === 'ACTIVE' || upperStatus === 'EXPIRED';
          const canTerminate = upperStatus === 'ACTIVE';

          return (
            <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Inspect contract"
                onClick={() => setInspectContractId(c.refId)}
              >
                <Eye className="size-3.5" />
              </Button>
              <Can I="update" a="Contract">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Edit contract"
                  onClick={() => openEditContract(c.refId)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                {canActivate ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Activate contract"
                    className="text-success hover:text-success"
                    onClick={() =>
                      setActivateTarget({ refId: c.refId, contractNumber: c.contractNumber })
                    }
                  >
                    <CheckCircle2 className="size-3.5" />
                  </Button>
                ) : null}
                {canRenew ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Renew contract"
                    onClick={() => openRenewContract(c.refId)}
                  >
                    <RotateCw className="size-3.5" />
                  </Button>
                ) : null}
                {canTerminate ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Terminate contract"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setTerminateTarget({ refId: c.refId, contractNumber: c.contractNumber })
                    }
                  >
                    <XCircle className="size-3.5" />
                  </Button>
                ) : null}
              </Can>
              <Can I="delete" a="Contract">
                {!c.isActive ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete inactive contract"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteContractTarget(c)}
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
    [language],
  );

  if (detailQuery.isLoading) {
    return (
      <PageShell>
        <div className="space-y-4">
          <Skeleton className="h-14 w-full rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </PageShell>
    );
  }

  if (detailQuery.isError || !detail) {
    return (
      <PageShell>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="size-3.5" />
            Back to Employments
          </Button>
        </div>
        <Panel>
          <EmptyState
            icon="CircleAlert"
            title="Unable to load employment record"
            body="This employment record may have been removed or you may not have permission to view it."
            action={
              <Button size="sm" variant="outline" onClick={() => void detailQuery.refetch()}>
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            }
          />
        </Panel>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="size-3.5" />
          Back to Employments
        </Button>
        <HrmCopyLinkButton onClick={onCopyDeepLink} />
      </div>

      <PageHeader
        eyebrow={`Employment · ${detail.employeeCode}`}
        title={`${detail.employeeFullName} — ${detail.positionTitle}`}
        description={`${detail.positionCode} · ${orgUnitLabel} · ${legalEntityLabel}`}
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              {formatSmartEnumDisplay(EMPLOYMENT_ASSIGNMENT_TYPE_SEED, detail.assignmentType)}
            </Badge>
            {detail.isPrimary ? (
              <Badge variant="default" className="normal-case tracking-normal">
                Primary Assignment
              </Badge>
            ) : null}
            <Badge variant="secondary" className="normal-case tracking-normal tabular">
              {String(detail.ftePercentage)}% FTE
            </Badge>
            <StatusPill status={detail.isActive ? 'Active' : 'Inactive'} />
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Can I="update" a="Employment">
              <Button size="sm" variant="outline" onClick={() => onEditEmployment(detail)}>
                <Pencil className="size-3.5" />
                Edit
              </Button>
              {!detail.isPrimary && detail.isActive ? (
                <Button size="sm" variant="outline" onClick={() => onSetPrimary(detail)}>
                  <Star className="size-3.5" />
                  Set Primary
                </Button>
              ) : null}
              <Button size="sm" variant="outline" onClick={() => onMapContract(detail)}>
                <Link2 className="size-3.5" />
                Map Contract
              </Button>
              {detail.isActive ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onEndEmployment(detail)}
                >
                  <PowerOff className="size-3.5" />
                  End Employment
                </Button>
              ) : null}
            </Can>
            <Can I="delete" a="Employment">
              {!detail.isActive ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onDeleteEmployment(detail)}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              ) : null}
            </Can>
          </div>
        }
      />

      {/* Employment Overview Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Employee & Identity"
          actions={
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-primary"
              onClick={() =>
                void navigate({
                  to: '/$moduleId/$menuId',
                  params: { moduleId: 'hrm', menuId: 'employees' },
                  search: { section: 'employees', inspectId: detail.employeeRefId },
                })
              }
            >
              Profile
              <ExternalLink className="size-3" />
            </Button>
          }
        >
          <div className="space-y-2">
            <InfoRow label="Employee Code" value={<span className="font-mono">{detail.employeeCode}</span>} />
            <InfoRow label="Local Name" value={detail.employeeFullName} />
            <InfoRow label="International Name" value={detail.employeeInternationalFullName} />
            <InfoRow
              label="Identity Account"
              value={
                detail.userId && boundUser ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar className="size-4">
                      {boundUser.imageUrl ? (
                        <AvatarImage src={boundUser.imageUrl} alt={boundUser.displayName} />
                      ) : null}
                      <AvatarFallback className="text-[8px]">{boundUser.initials}</AvatarFallback>
                    </Avatar>
                    <span>{boundUser.displayName}</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Unbound</span>
                )
              }
            />
          </div>
        </Panel>

        <Panel title="Assignment & Position">
          <InfoRow label="Legal Entity" value={legalEntityLabel} />
          <InfoRow label="Organization Unit" value={orgUnitLabel} />
          <InfoRow
            label="Position"
            value={
              <span>
                <span className="font-mono">{detail.positionCode}</span> · {detail.positionTitle}
              </span>
            }
          />
          <InfoRow
            label="Effective Window"
            value={`${formatDate(detail.effectiveFrom, language)} → ${
              detail.effectiveTo ? formatDate(detail.effectiveTo, language) : 'Present'
            }`}
          />
          <InfoRow label="Reason" value={detail.reason || '—'} />
        </Panel>

        <Panel
          title="Active Contract"
          actions={
            <Can I="update" a="Employment">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs text-primary"
                onClick={() => onMapContract(detail)}
              >
                <Link2 className="size-3" />
                {detail.activeContract ? 'Change' : 'Map'}
              </Button>
            </Can>
          }
        >
          {detail.activeContract ? (
            <div>
              <InfoRow
                label="Contract #"
                value={<span className="font-mono">{detail.activeContract.contractNumber}</span>}
              />
              <InfoRow
                label="Type"
                value={formatSmartEnumDisplay(CONTRACT_TYPE_SEED, detail.activeContract.contractType)}
              />
              <InfoRow
                label="Status"
                value={<HrmStatusBadge status={detail.activeContract.status} kind="contract" />}
              />
              <InfoRow
                label="Base Salary"
                value={
                  detail.activeContract.baseSalary !== null
                    ? `${formatCurrency(
                        Number(detail.activeContract.baseSalary),
                        language,
                        detail.activeContract.currency || 'THB',
                      )} / ${formatSmartEnumDisplay(
                        PAY_FREQUENCY_SEED,
                        detail.activeContract.payFrequency,
                      )}`
                    : '—'
                }
              />
            </div>
          ) : (
            <div className="space-y-3 py-3 text-center">
              <p className="text-xs text-muted-foreground">
                No active contract is currently mapped to this employment.
              </p>
              <Can I="create" a="Contract">
                <Button size="sm" variant="outline" onClick={openCreateContract}>
                  <FilePlus2 className="size-3.5" />
                  Create Contract
                </Button>
              </Can>
            </div>
          )}
        </Panel>
      </div>

      {/* Embedded Contracts Section */}
      <Panel
        title="Employment Contracts"
        description="Contracts mapped to this employment assignment. Create, activate, renew, terminate, or inspect contract terms."
        bodyClassName="p-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border/70 bg-card px-2.5 py-1 text-xs text-foreground">
              <Switch
                checked={activeContractsOnly}
                onCheckedChange={setActiveContractsOnly}
              />
              <span>Active only</span>
            </label>
            <Can I="update" a="Employment">
              <Button size="sm" variant="outline" onClick={() => onMapContract(detail)}>
                <Link2 className="size-3.5" />
                Map Existing
              </Button>
            </Can>
            <Can I="create" a="Contract">
              <Button size="sm" onClick={openCreateContract}>
                <FilePlus2 className="size-3.5" />
                New Contract
              </Button>
            </Can>
          </div>
        }
      >
        <DataGrid
          data={contracts}
          columns={contractColumns}
          search={{ placeholder: 'Filter contracts…', filterLocally: true }}
          isLoading={contractsQuery.isLoading}
          isError={contractsQuery.isError}
          error={contractsQuery.error as Error | null}
          onRetry={() => void contractsQuery.refetch()}
          onRowClick={(row) => setInspectContractId(row.refId)}
          emptyIcon="FileText"
          emptyTitle="No contracts mapped"
          emptyDescription="Create a new contract for this employment or map an existing employee contract."
          getRowId={(row) => row.refId}
        />
      </Panel>

      <ContractFormDialog
        scope={scope}
        open={contractFormOpen}
        onOpenChange={setContractFormOpen}
        mode={contractMode}
        employeeRefId={detail.employeeRefId}
        employmentRefId={detail.refId}
        targetContractRefId={targetContractId}
      />

      <ContractDetailSheet
        scope={scope}
        contractRefId={inspectContractId}
        onClose={() => setInspectContractId(null)}
      />

      <ActivateContractDialog
        target={activateTarget}
        onClose={() => setActivateTarget(null)}
      />

      <TerminateContractDialog
        target={terminateTarget}
        onClose={() => setTerminateTarget(null)}
      />

      <HrmConfirmDialog
        open={Boolean(deleteContractTarget)}
        onOpenChange={(open) => !open && setDeleteContractTarget(null)}
        title="Delete Contract"
        description={`Soft-delete inactive contract "${deleteContractTarget?.contractNumber ?? ''}"?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteContractMutation.isPending}
        onConfirm={() => {
          if (deleteContractTarget) {
            deleteContractMutation.mutate({ path: { refId: deleteContractTarget.refId } });
          }
        }}
      />
    </PageShell>
  );
}
