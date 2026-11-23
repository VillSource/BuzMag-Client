import { useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useQuery } from '@tanstack/react-query';
import {
  BriefcaseBusiness,
  ExternalLink,
  FileText,
  Link2,
  Pencil,
  Power,
  RefreshCw,
  UserX,
} from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
import { getEmployeeQueryOptions } from '@/core/api/generated/hooks/employees/useGetEmployee';
import type { EmployeeDetailResponse } from '@/core/api/generated/types/EmployeeDetailResponse';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  CONTRACT_TYPE_SEED,
  EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
  EMPLOYMENT_TYPE_SEED,
  formatSmartEnumDisplay,
  GENDER_SEED,
  PAY_FREQUENCY_SEED,
  useLegalEntityLookupOptions,
} from '@/core/components/lookups';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { InfoRow, StatusPill } from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { formatCurrency, formatDate, initials } from '@/core/utils/format';
import {
  formatEmployeeIntlName,
  formatEmployeeName,
  HrmCopyLinkButton,
  HrmStatusBadge,
} from '@/modules/hrm/components/hrm-shared-ui';

function formatAddress(addr: EmployeeDetailResponse['address'] | null | undefined): string {
  if (!addr) return '—';
  if (addr.rawAddress) return addr.rawAddress;
  const parts = [
    addr.houseNo,
    addr.building,
    addr.moo ? `Moo ${addr.moo}` : null,
    addr.soi ? `Soi ${addr.soi}` : null,
    addr.road,
    addr.subDistrict,
    addr.district,
    addr.province,
    addr.postalCode,
    addr.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

export function EmployeeDetailSheet({
  scope,
  inspectRefId,
  onClose,
  onCopyDeepLink,
  onEdit,
  onBindAccount,
  onChangeStatus,
  onToggleActive,
  onTerminate,
}: {
  scope: TenantQueryScope;
  inspectRefId: string;
  onClose: () => void;
  onCopyDeepLink: () => void;
  onEdit: (detail: EmployeeDetailResponse) => void;
  onBindAccount: (detail: EmployeeDetailResponse) => void;
  onChangeStatus: (detail: EmployeeDetailResponse) => void;
  onToggleActive: (detail: EmployeeDetailResponse) => void;
  onTerminate: (detail: EmployeeDetailResponse) => void;
}) {
  const navigate = useNavigate();
  const language = scope.language as AppLanguage;

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getEmployeeQueryOptions({ path: { refId: inspectRefId } })),
    enabled: Boolean(inspectRefId),
  });

  const detail = detailQuery.data;
  const { items: legalEntities } = useLegalEntityLookupOptions({ enabled: Boolean(inspectRefId) });
  const legalEntityName = useMemo(() => {
    if (!detail) return '';
    const le = legalEntities.find((item) => item.refId === detail.legalEntityRefId);
    return le ? `${le.code} · ${le.legalName}` : detail.legalEntityRefId;
  }, [detail, legalEntities]);

  const userIds = useMemo(() => (detail?.userId ? [detail.userId] : []), [detail?.userId]);
  const { usersById } = useResolveUsers(userIds);
  const boundUser = detail?.userId ? usersById[detail.userId] : null;

  const fullName = detail ? formatEmployeeName(detail) : '';
  const intlFullName = detail ? formatEmployeeIntlName(detail) : '';

  return (
    <Sheet open={Boolean(inspectRefId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
          <SheetTitle className="truncate">
            {detail ? fullName : 'Employee Profile'}
          </SheetTitle>
          <SheetDescription className="truncate">
            {detail
              ? `${detail.employeeCode}${intlFullName ? ` · ${intlFullName}` : ''}`
              : 'Loading employee details…'}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          {detailQuery.isLoading ? (
            <div className="space-y-4 p-5">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : detailQuery.isError || !detail ? (
            <div className="space-y-3 p-6 text-center">
              <p className="text-sm font-medium text-destructive">Failed to load employee profile</p>
              <Button size="sm" variant="outline" onClick={() => void detailQuery.refetch()}>
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : (
            <div className="space-y-5 p-5">
              {/* Header Card */}
              <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                <Avatar className="size-12 shrink-0">
                  {detail.avatarUrl ? <AvatarImage src={detail.avatarUrl} alt={fullName} /> : null}
                  <AvatarFallback className="text-xs font-semibold">
                    {initials(fullName || detail.employeeCode) || 'EM'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {detail.employeeCode}
                    </span>
                    <HrmStatusBadge status={detail.status} kind="employee" />
                    <StatusPill status={detail.isActive ? 'Active' : 'Inactive'} />
                  </div>
                  <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{detail.workEmail}</p>
                </div>
              </div>

              {/* Identity User Account Binding */}
              <div className="rounded-xl border border-border/70 bg-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Identity User Account
                  </span>
                  <Can I="update" a="Employee">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => onBindAccount(detail)}
                    >
                      <Link2 className="size-3" />
                      {detail.userId ? 'Manage Binding' : 'Bind Account'}
                    </Button>
                  </Can>
                </div>
                {detail.userId && boundUser ? (
                  <div className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <Avatar className="size-7 shrink-0">
                      {boundUser.imageUrl ? (
                        <AvatarImage src={boundUser.imageUrl} alt={boundUser.displayName} />
                      ) : null}
                      <AvatarFallback className="text-[10px]">{boundUser.initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {boundUser.displayName}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {boundUser.email || boundUser.userName || detail.userId}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Not linked to any Identity login account.
                  </p>
                )}
              </div>

              {/* Employment & Work Details */}
              <div className="rounded-xl border border-border/70 bg-card px-3.5 py-1">
                <InfoRow label="Legal Entity" value={legalEntityName} />
                <InfoRow
                  label="Employment Type"
                  value={formatSmartEnumDisplay(EMPLOYMENT_TYPE_SEED, detail.employmentType)}
                />
                <InfoRow label="Hire Date" value={formatDate(detail.hireDate, language)} />
                <InfoRow
                  label="Probation End"
                  value={detail.probationEndDate ? formatDate(detail.probationEndDate, language) : '—'}
                />
                {detail.terminationDate ? (
                  <>
                    <InfoRow
                      label="Termination Date"
                      value={formatDate(detail.terminationDate, language)}
                    />
                    <InfoRow label="Termination Reason" value={detail.terminationReason || '—'} />
                  </>
                ) : null}
                <InfoRow label="Work Phone" value={detail.workPhone || '—'} />
                <InfoRow label="Mobile Phone" value={detail.mobilePhone || '—'} />
                <InfoRow label="Personal Email" value={detail.personalEmail || '—'} />
              </div>

              {/* Personal & Emergency */}
              <div className="rounded-xl border border-border/70 bg-card px-3.5 py-1">
                <InfoRow
                  label="Gender"
                  value={formatSmartEnumDisplay(GENDER_SEED, detail.gender)}
                />
                <InfoRow
                  label="Date of Birth"
                  value={detail.dateOfBirth ? formatDate(detail.dateOfBirth, language) : '—'}
                />
                <InfoRow label="Nationality" value={detail.nationality || '—'} />
                <InfoRow label="National ID" value={detail.nationalId || '—'} />
                <InfoRow label="Passport" value={detail.passportNumber || '—'} />
                <InfoRow label="Address" value={formatAddress(detail.address)} />
                <InfoRow
                  label="Emergency Contact"
                  value={
                    detail.emergencyContactName
                      ? `${detail.emergencyContactName}${
                          detail.emergencyContactRelationship
                            ? ` (${detail.emergencyContactRelationship})`
                            : ''
                        }${detail.emergencyContactPhone ? ` · ${detail.emergencyContactPhone}` : ''}`
                      : '—'
                  }
                />
              </div>

              {/* Employments */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <BriefcaseBusiness className="size-3.5 text-primary" />
                    <span>Employments ({detail.employments.length})</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-primary"
                    onClick={() =>
                      void navigate({
                        to: '/$moduleId/$menuId',
                        params: { moduleId: 'hrm', menuId: 'employments' },
                        search: { section: 'employees', employeeRefId: detail.refId },
                      })
                    }
                  >
                    Open Employments
                    <ExternalLink className="size-3" />
                  </Button>
                </div>
                {detail.employments.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border/70 px-3 py-2.5 text-xs text-muted-foreground">
                    No position assignments recorded.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {detail.employments.map((emp) => (
                      <button
                        key={emp.refId}
                        type="button"
                        onClick={() =>
                          void navigate({
                            to: '/$moduleId/$menuId',
                            params: { moduleId: 'hrm', menuId: 'employments' },
                            search: { section: 'employees', inspectId: emp.refId },
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left transition-colors hover:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-medium text-foreground">
                              {emp.positionCode} · {emp.positionTitle}
                            </span>
                            {emp.isPrimary ? (
                              <Badge variant="default" className="px-1.5 py-0 text-[9px] normal-case">
                                Primary
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {formatSmartEnumDisplay(
                              EMPLOYMENT_ASSIGNMENT_TYPE_SEED,
                              emp.assignmentType,
                            )}{' '}
                            · {String(emp.ftePercentage)}% FTE ·{' '}
                            {formatDate(emp.effectiveFrom, language)}
                          </p>
                        </div>
                        <StatusPill status={emp.isActive ? 'Active' : 'Inactive'} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Contract */}
              {detail.activeContract ? (
                <div className="rounded-xl border border-border/70 bg-card p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <FileText className="size-3.5 text-primary" />
                      <span>Active Contract</span>
                    </div>
                    <HrmStatusBadge status={detail.activeContract.status} kind="contract" />
                  </div>
                  <div className="text-xs text-foreground font-mono">
                    {detail.activeContract.contractNumber}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {formatSmartEnumDisplay(
                        CONTRACT_TYPE_SEED,
                        detail.activeContract.contractType,
                      )}
                    </span>
                    <span>·</span>
                    <span>
                      {detail.activeContract.baseSalary !== null
                        ? `${formatCurrency(
                            Number(detail.activeContract.baseSalary),
                            language,
                            detail.activeContract.currency || 'THB',
                          )} / ${formatSmartEnumDisplay(
                            PAY_FREQUENCY_SEED,
                            detail.activeContract.payFrequency,
                          )}`
                        : 'No base salary set'}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </ScrollArea>

        <SheetFooter className="border-t border-border/70 px-5 py-3 flex-wrap gap-2 sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <HrmCopyLinkButton onClick={onCopyDeepLink} />
          </div>
          {detail ? (
            <Can I="update" a="Employee">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={() => onChangeStatus(detail)}>
                  Status
                </Button>
                <Button size="sm" variant="outline" onClick={() => onToggleActive(detail)}>
                  <Power className="size-3.5" />
                  {detail.isActive ? 'Deactivate' : 'Activate'}
                </Button>
                {detail.status.toUpperCase() !== 'TERMINATED' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onTerminate(detail)}
                  >
                    <UserX className="size-3.5" />
                    Terminate
                  </Button>
                ) : null}
                <Button size="sm" onClick={() => onEdit(detail)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
              </div>
            </Can>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
