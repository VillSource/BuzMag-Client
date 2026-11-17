import type { ReactNode } from 'react';
import { CheckCircle2, Copy } from 'lucide-react';
import type { ZodType } from 'zod';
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
import { cn } from '@/core/utils/cn';
import type { OrgAutoDraftController } from '@/modules/organization/hooks/use-org-draft-form';

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  required = false,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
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

export function parseDateToUtcIso(
  dateStr: string,
  endOfDay = false,
): string | null {
  const trimmed = dateStr.trim();
  if (!ISO_DATE_RE.test(trimmed)) return null;
  const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const candidate = `${trimmed}${suffix}`;
  const ms = Date.parse(candidate);
  if (Number.isNaN(ms)) return null;
  const parsed = new Date(ms);
  // Reject overflowed calendar dates like 2026-02-30
  if (parsed.toISOString().slice(0, 10) !== trimmed) return null;
  return candidate;
}

export function collectDescendantIds<
  T extends { refId: string; parentRefId?: string | null },
>(rootId: string, items: readonly T[]): Set<string> {
  const blocked = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const item of items) {
      if (item.parentRefId && blocked.has(item.parentRefId) && !blocked.has(item.refId)) {
        blocked.add(item.refId);
        added = true;
      }
    }
  }
  return blocked;
}

interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  onConfirm: () => void;
}

export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  isPending = false,
  onConfirm,
}: ConfirmActionDialogProps) {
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

export function OrgCopyLinkButton({
  onClick,
  label = 'Copy link',
  variant = 'outline',
  className,
}: {
  onClick: () => void;
  label?: string;
  variant?: 'outline' | 'ghost';
  className?: string;
}) {
  return (
    <Button type="button" variant={variant} size="sm" onClick={onClick} className={className}>
      <Copy className="size-3.5" />
      {label}
    </Button>
  );
}

export function OrgDraftStatusBar({ draft }: { draft: OrgAutoDraftController }) {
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
