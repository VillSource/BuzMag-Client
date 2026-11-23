import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getEmployeeContractsQueryOptions } from '@/core/api/generated/hooks/contracts/useGetEmployeeContracts';
import { endEmploymentMutationOptions } from '@/core/api/generated/hooks/employments/useEndEmployment';
import { mapEmploymentContractMutationOptions } from '@/core/api/generated/hooks/employments/useMapEmploymentContract';
import { endEmploymentBodySchema } from '@/core/api/generated/zod/employments/endEmploymentSchema';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import { LookupSelect } from '@/core/components/lookups';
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
import { Textarea } from '@/core/components/ui/textarea';
import {
  emptyToNull,
  HrmFormField,
  parseDateToUtcIso,
  validateWithZod,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers } from '@/modules/hrm/hooks/use-hrm-page';

export interface EndEmploymentTarget {
  refId: string;
  employeeFullName: string;
  positionTitle: string;
}

export function EndEmploymentDialog({
  target,
  onClose,
}: {
  target: EndEmploymentTarget | null;
  onClose: () => void;
}) {
  const [effectiveTo, setEffectiveTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  useEffect(() => {
    if (!target) return;
    setEffectiveTo(new Date().toISOString().slice(0, 10));
    setReason('');
    setErrors({});
  }, [target]);

  const mutation = useMutation({
    ...endEmploymentMutationOptions(),
    ...mutationHandlers(
      { success: 'Employment ended', failure: 'Failed to end employment' },
      onClose,
    ),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    const iso = parseDateToUtcIso(effectiveTo, true);
    if (!iso) {
      setErrors({ effectiveTo: 'Enter a valid end date' });
      return;
    }
    const res = validateWithZod(endEmploymentBodySchema, {
      effectiveTo: iso,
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
          <DialogTitle>End Employment</DialogTitle>
          <DialogDescription>
            Close active assignment <strong>{target?.positionTitle}</strong> for{' '}
            <strong>{target?.employeeFullName}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <HrmFormField label="Effective End Date" required error={errors.effectiveTo}>
            <Input
              type="date"
              value={effectiveTo}
              onChange={(e) => {
                setEffectiveTo(e.target.value);
                setErrors({});
              }}
            />
          </HrmFormField>
          <HrmFormField label="Reason" error={errors.reason}>
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Transfer completed, resignation, end of acting period…"
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? 'Ending…' : 'End Employment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface MapEmploymentContractTarget {
  employmentRefId: string;
  employeeRefId: string;
  employeeFullName: string;
  currentContractRefId: string | null;
}

export function MapEmploymentContractDialog({
  scope,
  target,
  onClose,
}: {
  scope: TenantQueryScope;
  target: MapEmploymentContractTarget | null;
  onClose: () => void;
}) {
  const [contractRefId, setContractRefId] = useState('');
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/contracts',
  ]);

  useEffect(() => {
    if (!target) return;
    setContractRefId(target.currentContractRefId ?? '');
  }, [target]);

  const contractsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getEmployeeContractsQueryOptions({
        path: { employeeRefId: target?.employeeRefId ?? '' },
        query: { activeOnly: false },
      }),
    ),
    enabled: Boolean(target?.employeeRefId),
  });

  const mutation = useMutation({
    ...mapEmploymentContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Employment contract mapping updated', failure: 'Failed to map contract' },
      onClose,
    ),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    mutation.mutate({
      path: { refId: target.employmentRefId },
      body: { contractRefId: emptyToNull(contractRefId) },
    });
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Map Employment Contract</DialogTitle>
          <DialogDescription>
            Link or unmap an employment contract for <strong>{target?.employeeFullName}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <HrmFormField
            label="Contract"
            hint="Select a contract belonging to this employee, or choose None to unmap."
          >
            <LookupSelect
              value={contractRefId}
              isLoading={contractsQuery.isLoading}
              emptyLabel="None (Unmap contract)"
              options={(contractsQuery.data ?? []).map((c) => ({
                value: c.refId,
                label: `${c.contractNumber} · ${c.contractType} (${c.status})`,
                keywords: [c.contractNumber, c.contractType, c.status],
              }))}
              onValueChange={setContractRefId}
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Apply Mapping'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
