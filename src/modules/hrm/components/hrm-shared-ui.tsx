import type { FormEvent, ReactNode } from 'react';
import { CheckCircle2, Copy } from 'lucide-react';
import type { ZodType } from 'zod';
import {
  CONTRACT_STATUS_SEED,
  EMPLOYEE_STATUS_SEED,
  formatSmartEnumDisplay,
} from '@/core/components/lookups';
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
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Skeleton } from '@/core/components/ui/skeleton';
import type { EntityAutoDraftController } from '@/core/hooks/use-entity-auto-draft';
import { cn } from '@/core/utils/cn';

/* -------------------------------------------------------------------------- */
/* Validation & Date Helpers                                                  */
/* -------------------------------------------------------------------------- */

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

export function validateWithZod<T>(
  schema: ZodType<T>,
  input: Record<string, unknown>,
  requiredStringKeys: readonly string[] = [],
): ValidationResult<T> {
  const missingErrors: Record<string, string> = {};
  for (const key of requiredStringKeys) {
    const value = input[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      missingErrors[key] = 'This field is required';
    }
  }

  const parsed = schema.safeParse(input);
  if (parsed.success && Object.keys(missingErrors).length === 0) {
    return { success: true, data: parsed.data };
  }

  const errors: Record<string, string> = { ...missingErrors };
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.length > 0 ? issue.path.join('.') : '_form';
      if (!errors[pathKey]) {
        errors[pathKey] = issue.message;
      }
    }
  }
  return { success: false, errors };
}

export function emptyToNull(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateToUtcIso(dateStr: string, endOfDay = false): string | null {
  const trimmed = dateStr.trim();
  if (!ISO_DATE_RE.test(trimmed)) return null;
  const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const candidate = `${trimmed}${suffix}`;
  const ms = Date.parse(candidate);
  if (Number.isNaN(ms)) return null;
  const parsed = new Date(ms);
  if (parsed.toISOString().slice(0, 10) !== trimmed) return null;
  return candidate;
}

export function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function formatEmployeeName(emp: {
  title?: string | null;
  firstName: string;
  middleName?: string | null;
  lastName: string;
}): string {
  return [emp.title, emp.firstName, emp.middleName, emp.lastName]
    .filter((p) => typeof p === 'string' && p.trim().length > 0)
    .join(' ');
}

export function formatEmployeeIntlName(emp: {
  internationalTitle?: string | null;
  internationalFirstName: string;
  internationalMiddleName?: string | null;
  internationalLastName: string;
}): string {
  return [
    emp.internationalTitle,
    emp.internationalFirstName,
    emp.internationalMiddleName,
    emp.internationalLastName,
  ]
    .filter((p) => typeof p === 'string' && p.trim().length > 0)
    .join(' ');
}

/* -------------------------------------------------------------------------- */
/* Status & Form UI Wrappers                                                  */
/* -------------------------------------------------------------------------- */

const HRM_STATUS_VARIANTS: Record<
  string,
  'success' | 'warning' | 'destructive' | 'info' | 'outline' | 'secondary'
> = {
  ACTIVE: 'success',
  PROBATION: 'info',
  ON_LEAVE: 'warning',
  SUSPENDED: 'warning',
  TERMINATED: 'destructive',
  DRAFT: 'outline',
  EXPIRED: 'warning',
  RENEWED: 'secondary',
};

export function HrmStatusBadge({
  status,
  kind = 'employee',
  className,
}: {
  status: string;
  kind?: 'employee' | 'contract';
  className?: string;
}) {
  const key = status.trim().toUpperCase();
  const variant = HRM_STATUS_VARIANTS[key] ?? 'outline';
  const label =
    kind === 'contract'
      ? formatSmartEnumDisplay(CONTRACT_STATUS_SEED, key, status)
      : formatSmartEnumDisplay(EMPLOYEE_STATUS_SEED, key, status);

  return (
    <Badge variant={variant} className={cn('normal-case tracking-normal', className)}>
      {label}
    </Badge>
  );
}

export function HrmHeaderMeta({
  countLabel,
  hasCreateDraft = false,
}: {
  countLabel: string;
  hasCreateDraft?: boolean;
}) {
  return (
    <>
      <Badge variant="outline" className="normal-case tracking-normal tabular">
        {countLabel}
      </Badge>
      {hasCreateDraft ? (
        <Badge variant="info" className="normal-case tracking-normal">
          Saved draft
        </Badge>
      ) : null}
    </>
  );
}

export function HrmCopyLinkButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      <Copy className="size-3.5" />
      Copy link
    </Button>
  );
}

export function HrmFormField({
  label,
  required = false,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label className="text-xs font-medium text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-destructive">*</span> : null}
      </Label>
      {children}
      {hint && !error ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      {error ? <p className="text-[11px] font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

export function HrmDraftStatusBar({ draft }: { draft: EntityAutoDraftController }) {
  const statusLabel =
    draft.status === 'saving'
      ? 'Saving draft…'
      : draft.status === 'saved'
        ? 'Draft saved to IndexedDB'
        : draft.status === 'restored'
          ? 'Restored from IndexedDB'
          : draft.isDirty
            ? 'Unsaved changes'
            : 'Auto-saves every 400ms';

  const savedTone = draft.status === 'saved' || draft.status === 'restored';

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <CheckCircle2 className={cn('size-3.5 shrink-0', savedTone && 'text-success')} />
        {statusLabel}
      </span>
      {draft.isDirty || draft.hasDraft ? (
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={draft.discardDraft}
        >
          Discard draft
        </button>
      ) : null}
    </div>
  );
}

export function HrmFormDialog({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  draft,
  isEditing,
  isSaving,
  isLoadingDetail = false,
  submitLabel,
  maxWidthClassName = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  onSubmit: (event: FormEvent) => void;
  draft: EntityAutoDraftController;
  isEditing: boolean;
  isSaving: boolean;
  isLoadingDetail?: boolean;
  submitLabel?: string;
  maxWidthClassName?: string;
  children: ReactNode;
}) {
  const resolvedLabel = submitLabel ?? (isEditing ? 'Save Changes' : 'Create');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('flex max-h-[90vh] flex-col gap-0 p-0', maxWidthClassName)}>
        <DialogHeader className="border-b border-border/70 px-6 py-4">
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <ScrollArea className="flex-1 px-6 py-4">
            {isEditing && isLoadingDetail ? (
              <div className="space-y-3 py-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <div className="space-y-4 pb-1">{children}</div>
            )}
          </ScrollArea>

          <div className="border-t border-border/70 px-6 py-3">
            <HrmDraftStatusBar draft={draft} />
          </div>

          <DialogFooter className="border-t border-border/70 px-6 py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || (isEditing && isLoadingDetail)}>
              {isSaving ? 'Saving…' : resolvedLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function HrmConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  isPending = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? 'Working…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
