import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { terminateEmployeeMutationOptions } from '@/core/api/generated/hooks/employees/useTerminateEmployee';
import { updateEmployeeStatusMutationOptions } from '@/core/api/generated/hooks/employees/useUpdateEmployeeStatus';
import { terminateEmployeeBodySchema } from '@/core/api/generated/zod/employees/terminateEmployeeSchema';
import { updateEmployeeStatusBodySchema } from '@/core/api/generated/zod/employees/updateEmployeeStatusSchema';
import { EmployeeStatusSelect } from '@/core/components/lookups';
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

export interface EmployeeActionTarget {
  refId: string;
  employeeCode: string;
  fullName: string;
  status: string;
}

export function EmployeeStatusDialog({
  target,
  onClose,
}: {
  target: EmployeeActionTarget | null;
  onClose: () => void;
}) {
  const [status, setStatus] = useState('ACTIVE');
  const [error, setError] = useState<string | undefined>(undefined);
  const mutationHandlers = useHrmMutationHandlers('/api/v1/employee-directory/employees');

  useEffect(() => {
    if (!target) return;
    setStatus(target.status || 'ACTIVE');
    setError(undefined);
  }, [target]);

  const mutation = useMutation({
    ...updateEmployeeStatusMutationOptions(),
    ...mutationHandlers(
      { success: 'Employee status updated', failure: 'Failed to update status' },
      onClose,
    ),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    const res = validateWithZod(updateEmployeeStatusBodySchema, { status }, ['status']);
    if (!res.success) {
      setError(res.errors.status ?? 'Select a status');
      return;
    }
    mutation.mutate({ path: { refId: target.refId }, body: res.data });
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Update Employee Status</DialogTitle>
          <DialogDescription>
            Change lifecycle status for <strong>{target?.employeeCode} · {target?.fullName}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <HrmFormField label="Employee Status" required error={error}>
            <EmployeeStatusSelect
              value={status}
              allowEmpty={false}
              onValueChange={(val) => {
                setStatus(val);
                setError(undefined);
              }}
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Update Status'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TerminateEmployeeDialog({
  target,
  onClose,
}: {
  target: EmployeeActionTarget | null;
  onClose: () => void;
}) {
  const [terminationDate, setTerminationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/employees',
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/contracts',
  ]);

  useEffect(() => {
    if (!target) return;
    setTerminationDate(new Date().toISOString().slice(0, 10));
    setReason('');
    setErrors({});
  }, [target]);

  const mutation = useMutation({
    ...terminateEmployeeMutationOptions(),
    ...mutationHandlers(
      { success: 'Employee terminated', failure: 'Failed to terminate employee' },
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
    const res = validateWithZod(terminateEmployeeBodySchema, {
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
          <DialogTitle>Terminate Employee</DialogTitle>
          <DialogDescription>
            Terminate <strong>{target?.employeeCode} · {target?.fullName}</strong>. Active
            employments will be ended automatically.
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
              placeholder="Optional separation or termination notes"
            />
          </HrmFormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? 'Terminating…' : 'Confirm Termination'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
