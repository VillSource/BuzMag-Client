import type { FormEvent, ReactNode } from 'react';
import { Can } from '@casl/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Power, Trash2 } from 'lucide-react';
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
import { Input } from '@/core/components/ui/input';
import { StatusPill } from '@/core/components/ui/page-kit';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import {
  ConfirmActionDialog,
  FormField,
  OrgDraftStatusBar,
} from '@/modules/organization/components/org-form-helpers';
import type { OrgAutoDraftController } from '@/modules/organization/hooks/use-org-draft-form';

/* -------------------------------------------------------------------------- */
/* Page header                                                                 */
/* -------------------------------------------------------------------------- */

interface OrgHeaderMetaProps {
  countLabel: string;
  sectionTitle?: string;
  hasCreateDraft?: boolean;
}

/** Count / optional section / "Saved draft" badges shown in CRUD utility bars. */
export function OrgHeaderMeta({ countLabel, sectionTitle, hasCreateDraft = false }: OrgHeaderMetaProps) {
  return (
    <>
      <Badge variant="outline" className="normal-case tracking-normal tabular">
        {countLabel}
      </Badge>
      {sectionTitle ? (
        <Badge variant="secondary" className="normal-case tracking-normal">
          {sectionTitle}
        </Badge>
      ) : null}
      {hasCreateDraft ? (
        <Badge variant="info" className="normal-case tracking-normal">
          Saved draft
        </Badge>
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Table columns                                                               */
/* -------------------------------------------------------------------------- */

export function orgCodeColumn<T extends { code: string }>(): ColumnDef<T, unknown> {
  return {
    accessorKey: 'code',
    header: 'Code',
    cell: ({ row }) => (
      <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
    ),
  };
}

export function orgNameColumn<T extends { name: string; intlName: string }>(
  header: string,
): ColumnDef<T, unknown> {
  return {
    accessorKey: 'name',
    header,
    cell: ({ row }) => (
      <div>
        <div className="font-medium text-foreground">{row.original.name}</div>
        <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
      </div>
    ),
  };
}

export function orgDescriptionColumn<T extends { description?: string | null }>(): ColumnDef<
  T,
  unknown
> {
  return {
    accessorKey: 'description',
    header: 'Description',
    cell: ({ row }) => (
      <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
        {row.original.description || '—'}
      </span>
    ),
  };
}

export function orgStatusColumn<T extends { isActive: boolean }>(): ColumnDef<T, unknown> {
  return {
    accessorKey: 'isActive',
    header: 'Status',
    cell: ({ row }) => <StatusPill status={row.original.isActive ? 'Active' : 'Inactive'} />,
  };
}

interface OrgRowActionsProps {
  /** CASL subject, e.g. `JobFamily`. */
  subject: string;
  isActive: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}

/** Edit / activate-deactivate / delete icon buttons gated by CASL. */
export function OrgRowActions({
  subject,
  isActive,
  onEdit,
  onToggleActive,
  onDelete,
}: OrgRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      <Can I="update" a={subject}>
        <Button variant="ghost" size="icon-sm" onClick={onEdit} title="Edit">
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleActive}
          title={isActive ? 'Deactivate' : 'Activate'}
        >
          <Power className="size-3.5" />
        </Button>
      </Can>
      <Can I="delete" a={subject}>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
          title="Delete"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </Can>
    </div>
  );
}

export function orgActionsColumn<T>(
  render: (item: T) => ReactNode,
): ColumnDef<T, unknown> {
  return {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row }) => render(row.original),
  };
}

/* -------------------------------------------------------------------------- */
/* Form dialog                                                                 */
/* -------------------------------------------------------------------------- */

interface OrgFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  onSubmit: (event: FormEvent) => void;
  draft: OrgAutoDraftController;
  isEditing: boolean;
  isSaving: boolean;
  isLoadingDetail?: boolean;
  maxWidthClassName?: string;
  children: ReactNode;
}

/** Dialog shell: header, form body, draft status bar and Cancel/Save footer. */
export function OrgFormDialog({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  draft,
  isEditing,
  isSaving,
  isLoadingDetail = false,
  maxWidthClassName = 'max-w-lg',
  children,
}: OrgFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={maxWidthClassName}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {children}

          <OrgDraftStatusBar draft={draft} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || (isEditing && isLoadingDetail)}>
              {isSaving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface OrgTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  type?: 'text' | 'number';
  min?: number;
  className?: string;
}

export function OrgTextField({
  label,
  value,
  onChange,
  required,
  error,
  hint,
  placeholder,
  type,
  min,
  className,
}: OrgTextFieldProps) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} className={className}>
      <Input
        type={type}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </FormField>
  );
}

interface OrgTextareaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  rows?: number;
}

export function OrgTextareaField({
  label,
  value,
  onChange,
  error,
  placeholder,
  rows = 3,
}: OrgTextareaFieldProps) {
  return (
    <FormField label={label} error={error}>
      <Textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </FormField>
  );
}

interface OrgSwitchFieldProps {
  label?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** Bordered switch row, used for "Active immediately" on create forms. */
export function OrgSwitchField({
  label = 'Active immediately',
  checked,
  onCheckedChange,
}: OrgSwitchFieldProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Delete confirmation                                                         */
/* -------------------------------------------------------------------------- */

interface OrgDeleteDialogProps {
  target: { name: string; code: string } | null;
  entityLabel: string;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** Optional sentence appended to the confirmation text. */
  note?: string;
}

export function OrgDeleteDialog({
  target,
  entityLabel,
  isPending,
  onClose,
  onConfirm,
  note,
}: OrgDeleteDialogProps) {
  const base = `Delete "${target?.name ?? ''}" (${target?.code ?? ''})?`;
  return (
    <ConfirmActionDialog
      open={Boolean(target)}
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${entityLabel}`}
      description={note ? `${base} ${note}` : base}
      confirmLabel="Delete"
      destructive
      isPending={isPending}
      onConfirm={onConfirm}
    />
  );
}
