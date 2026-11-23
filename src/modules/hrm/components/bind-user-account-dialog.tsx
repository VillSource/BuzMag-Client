import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link2, Unlink } from 'lucide-react';
import { bindEmployeeUserMutationOptions } from '@/core/api/generated/hooks/employees/useBindEmployeeUser';
import { unbindEmployeeUserMutationOptions } from '@/core/api/generated/hooks/employees/useUnbindEmployeeUser';
import { bindEmployeeUserBodySchema } from '@/core/api/generated/zod/employees/bindEmployeeUserSchema';
import { UserAccountSelect } from '@/core/components/lookups';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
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
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { HrmFormField, validateWithZod } from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers } from '@/modules/hrm/hooks/use-hrm-page';

export interface EmployeeAccountBindTarget {
  refId: string;
  employeeCode: string;
  fullName: string;
  workEmail: string;
  userId: string | null;
}

/**
 * Dialog for binding, changing, or unbinding an Identity user account on an Employee.
 */
export function BindUserAccountDialog({
  target,
  onClose,
}: {
  target: EmployeeAccountBindTarget | null;
  onClose: () => void;
}) {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const mutationHandlers = useHrmMutationHandlers('/api/v1/employee-directory/employees');

  useEffect(() => {
    if (!target) return;
    setSelectedUserId(target.userId ?? '');
    setError(undefined);
  }, [target]);

  const currentIds = useMemo(
    () => (target?.userId ? [target.userId] : []),
    [target?.userId],
  );
  const { usersById } = useResolveUsers(currentIds);
  const currentUser = target?.userId ? usersById[target.userId] : null;

  const bindMutation = useMutation({
    ...bindEmployeeUserMutationOptions(),
    ...mutationHandlers(
      { success: 'Identity user account bound to employee', failure: 'Failed to bind user account' },
      onClose,
    ),
  });

  const unbindMutation = useMutation({
    ...unbindEmployeeUserMutationOptions(),
    ...mutationHandlers(
      { success: 'Identity user account unbound', failure: 'Failed to unbind user account' },
      onClose,
    ),
  });

  const isPending = bindMutation.isPending || unbindMutation.isPending;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    const res = validateWithZod(
      bindEmployeeUserBodySchema,
      { userId: selectedUserId.trim() },
      ['userId'],
    );
    if (!res.success) {
      setError(res.errors.userId ?? 'Select a user account to bind');
      return;
    }
    bindMutation.mutate({ path: { refId: target.refId }, body: res.data });
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Bind Identity User Account</DialogTitle>
          <DialogDescription>
            Link <strong>{target?.employeeCode} · {target?.fullName}</strong> to an Identity login account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {target?.userId && currentUser ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="size-8 shrink-0">
                  {currentUser.imageUrl ? (
                    <AvatarImage src={currentUser.imageUrl} alt={currentUser.displayName} />
                  ) : null}
                  <AvatarFallback className="text-[10px] font-semibold">
                    {currentUser.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {currentUser.displayName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {currentUser.email || currentUser.userName || target.userId}
                  </p>
                </div>
              </div>
              <Badge variant="success" className="shrink-0 text-[10px] normal-case">
                Bound
              </Badge>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border/80 bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
              No Identity account is currently bound to this employee ({target?.workEmail}).
            </div>
          )}

          <HrmFormField
            label="Identity Account"
            required
            error={error}
            hint="Search active tenant users by display name, username, or email."
          >
            <UserAccountSelect
              value={selectedUserId}
              allowClear={false}
              onValueChange={(val) => {
                setSelectedUserId(val);
                setError(undefined);
              }}
            />
          </HrmFormField>

          <DialogFooter className="flex-wrap gap-2 sm:justify-between">
            <div>
              {target?.userId ? (
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={isPending}
                  onClick={() => unbindMutation.mutate({ path: { refId: target.refId } })}
                >
                  <Unlink className="size-3.5" />
                  Unbind
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || !selectedUserId}>
                <Link2 className="size-3.5" />
                {bindMutation.isPending ? 'Binding…' : target?.userId ? 'Update Binding' : 'Bind Account'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
