import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import type { AppLanguage } from '@/core/api/contracts';
import { activateContractMutationOptions } from '@/core/api/generated/hooks/contracts/useActivateContract';
import { getContractQueryOptions } from '@/core/api/generated/hooks/contracts/useGetContract';
import { terminateContractMutationOptions } from '@/core/api/generated/hooks/contracts/useTerminateContract';
import { terminateContractBodySchema } from '@/core/api/generated/zod/contracts/terminateContractSchema';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  CONTRACT_TYPE_SEED,
  formatSmartEnumDisplay,
  PAY_FREQUENCY_SEED,
} from '@/core/components/lookups';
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
import { Textarea } from '@/core/components/ui/textarea';
import { formatCurrency, formatDate } from '@/core/utils/format';
import {
  emptyToNull,
  HrmFormField,
  HrmStatusBadge,
  parseDateToUtcIso,
  validateWithZod,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers } from '@/modules/hrm/hooks/use-hrm-page';

export interface ContractActionTarget {
  refId: string;
  contractNumber: string;
}

export function ActivateContractDialog({
  target,
  onClose,
}: {
  target: ContractActionTarget | null;
  onClose: () => void;
}) {
  const [signedDate, setSignedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | undefined>(undefined);
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/contracts',
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  useEffect(() => {
    if (!target) return;
    setSignedDate(new Date().toISOString().slice(0, 10));
    setError(undefined);
  }, [target]);

  const mutation = useMutation({
    ...activateContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract activated', failure: 'Failed to activate contract' },
      onClose,
    ),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    const signedIso = signedDate.trim() ? parseDateToUtcIso(signedDate, false) : null;
    if (signedDate.trim() && !signedIso) {
      setError('Enter a valid signed date');
      return;
    }
    mutation.mutate({
      path: { refId: target.refId },
      body: { signedDate: signedIso },
    });
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Activate Contract</DialogTitle>
          <DialogDescription>
            Activate contract <strong className="font-mono">{target?.contractNumber}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <HrmFormField label="Signed Date (Optional)" error={error}>
            <Input
              type="date"
              value={signedDate}
              onChange={(e) => {
                setSignedDate(e.target.value);
                setError(undefined);
              }}
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Activating…' : 'Activate'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TerminateContractDialog({
  target,
  onClose,
}: {
  target: ContractActionTarget | null;
  onClose: () => void;
}) {
  const [terminationDate, setTerminationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/contracts',
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  useEffect(() => {
    if (!target) return;
    setTerminationDate(new Date().toISOString().slice(0, 10));
    setReason('');
    setErrors({});
  }, [target]);

  const mutation = useMutation({
    ...terminateContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract terminated', failure: 'Failed to terminate contract' },
      onClose,
    ),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    const iso = parseDateToUtcIso(terminationDate, false);
    if (!iso) {
      setErrors({ terminationDate: 'Enter a valid termination date' });
      return;
    }
    const res = validateWithZod(terminateContractBodySchema, {
      terminationDate: iso,
      reason: emptyToNull(reason),
    });
    if (!res.success) {
      setErrors(res.errors);
      return;
    }
    mutation.mutate({ path: { refId: target.refId }, body: res.data });
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Terminate Contract</DialogTitle>
          <DialogDescription>
            Terminate contract <strong className="font-mono">{target?.contractNumber}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <HrmFormField label="Termination Date" required error={errors.terminationDate}>
            <Input
              type="date"
              value={terminationDate}
              onChange={(e) => {
                setTerminationDate(e.target.value);
                setErrors({});
              }}
            />
          </HrmFormField>
          <HrmFormField label="Reason" error={errors.reason}>
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason for terminating contract"
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? 'Terminating…' : 'Terminate Contract'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ContractDetailSheet({
  scope,
  contractRefId,
  onClose,
}: {
  scope: TenantQueryScope;
  contractRefId: string | null;
  onClose: () => void;
}) {
  const language = scope.language as AppLanguage;
  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getContractQueryOptions({ path: { refId: contractRefId ?? '' } })),
    enabled: Boolean(contractRefId),
  });
  const detail = detailQuery.data;

  return (
    <Sheet open={Boolean(contractRefId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
          <SheetTitle className="font-mono">{detail?.contractNumber ?? 'Contract Detail'}</SheetTitle>
          <SheetDescription>
            {detail ? `${detail.employeeCode} · ${detail.employeeFullName}` : 'Loading contract…'}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          {detailQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : detailQuery.isError || !detail ? (
            <div className="space-y-3 p-6 text-center">
              <p className="text-sm text-destructive">Failed to load contract details</p>
              <Button size="sm" variant="outline" onClick={() => void detailQuery.refetch()}>
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : (
            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/25 px-3.5 py-2.5">
                <span className="text-xs font-medium text-foreground">
                  {formatSmartEnumDisplay(CONTRACT_TYPE_SEED, detail.contractType)}
                </span>
                <div className="flex items-center gap-1.5">
                  <HrmStatusBadge status={detail.status} kind="contract" />
                  <StatusPill status={detail.isActive ? 'Active' : 'Inactive'} />
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-card px-3.5 py-1">
                <InfoRow
                  label="Position"
                  value={
                    detail.positionCode
                      ? `${detail.positionCode} · ${detail.positionTitle ?? ''}`
                      : '—'
                  }
                />
                <InfoRow label="Start Date" value={formatDate(detail.startDate, language)} />
                <InfoRow
                  label="End Date"
                  value={detail.endDate ? formatDate(detail.endDate, language) : 'Open-ended'}
                />
                <InfoRow
                  label="Signed Date"
                  value={detail.signedDate ? formatDate(detail.signedDate, language) : '—'}
                />
                <InfoRow
                  label="Base Salary"
                  value={
                    detail.baseSalary !== null
                      ? formatCurrency(
                          Number(detail.baseSalary),
                          language,
                          detail.currency || 'THB',
                        )
                      : '—'
                  }
                />
                <InfoRow
                  label="Pay Frequency"
                  value={formatSmartEnumDisplay(PAY_FREQUENCY_SEED, detail.payFrequency)}
                />
                <InfoRow
                  label="Probation"
                  value={detail.probationDays !== null ? `${String(detail.probationDays)} days` : '—'}
                />
                <InfoRow
                  label="Notice Period"
                  value={
                    detail.noticePeriodDays !== null ? `${String(detail.noticePeriodDays)} days` : '—'
                  }
                />
                <InfoRow label="Work Schedule" value={detail.workSchedule || '—'} />
                <InfoRow label="Work Location" value={detail.workLocation || '—'} />
                <InfoRow label="Document Ref" value={detail.documentFileRefId || '—'} />
                {detail.terminationDate ? (
                  <>
                    <InfoRow
                      label="Terminated On"
                      value={formatDate(detail.terminationDate, language)}
                    />
                    <InfoRow label="Termination Reason" value={detail.terminationReason || '—'} />
                  </>
                ) : null}
                <InfoRow label="Notes" value={detail.notes || '—'} />
              </div>
            </div>
          )}
        </ScrollArea>

        <SheetFooter className="border-t border-border/70 px-5 py-3">
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
