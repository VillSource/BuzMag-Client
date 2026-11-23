import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createContractMutationOptions } from '@/core/api/generated/hooks/contracts/useCreateContract';
import { getContractQueryOptions } from '@/core/api/generated/hooks/contracts/useGetContract';
import { renewContractMutationOptions } from '@/core/api/generated/hooks/contracts/useRenewContract';
import { updateContractMutationOptions } from '@/core/api/generated/hooks/contracts/useUpdateContract';
import type { ContractDetailResponse } from '@/core/api/generated/types/ContractDetailResponse';
import { createContractBodySchema } from '@/core/api/generated/zod/contracts/createContractSchema';
import { renewContractBodySchema } from '@/core/api/generated/zod/contracts/renewContractSchema';
import { updateContractBodySchema } from '@/core/api/generated/zod/contracts/updateContractSchema';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  ContractTypeSelect,
  getContractTypeMeta,
  PayFrequencySelect,
} from '@/core/components/lookups';
import { Input } from '@/core/components/ui/input';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { useEntityAutoDraft } from '@/core/hooks/use-entity-auto-draft';
import {
  emptyToNull,
  HrmFormDialog,
  HrmFormField,
  isoToDateInput,
  parseDateToUtcIso,
  validateWithZod,
} from '@/modules/hrm/components/hrm-shared-ui';
import { useHrmMutationHandlers } from '@/modules/hrm/hooks/use-hrm-page';

export type ContractDialogMode = 'create' | 'edit' | 'renew';

export interface ContractFormState {
  contractNumber: string;
  contractType: string;
  startDate: string;
  endDate: string;
  signedDate: string;
  probationDays: string;
  noticePeriodDays: string;
  baseSalary: string;
  currency: string;
  payFrequency: string;
  workSchedule: string;
  workLocation: string;
  documentFileRefId: string;
  notes: string;
  activateImmediately: boolean;
}

const INITIAL_CONTRACT_FORM: ContractFormState = {
  contractNumber: '',
  contractType: 'PERMANENT',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  signedDate: '',
  probationDays: '',
  noticePeriodDays: '30',
  baseSalary: '',
  currency: 'THB',
  payFrequency: 'MONTHLY',
  workSchedule: '',
  workLocation: '',
  documentFileRefId: '',
  notes: '',
  activateImmediately: true,
};

function detailToFormState(detail: ContractDetailResponse, mode: ContractDialogMode): ContractFormState {
  return {
    contractNumber: mode === 'renew' ? `${detail.contractNumber}-R` : detail.contractNumber,
    contractType: detail.contractType,
    startDate:
      mode === 'renew'
        ? new Date().toISOString().slice(0, 10)
        : isoToDateInput(detail.startDate),
    endDate: mode === 'renew' ? '' : isoToDateInput(detail.endDate),
    signedDate: mode === 'renew' ? '' : isoToDateInput(detail.signedDate),
    probationDays: detail.probationDays !== null ? String(detail.probationDays) : '',
    noticePeriodDays: detail.noticePeriodDays !== null ? String(detail.noticePeriodDays) : '',
    baseSalary: detail.baseSalary !== null ? String(detail.baseSalary) : '',
    currency: detail.currency ?? 'THB',
    payFrequency: detail.payFrequency || 'MONTHLY',
    workSchedule: detail.workSchedule ?? '',
    workLocation: detail.workLocation ?? '',
    documentFileRefId: detail.documentFileRefId ?? '',
    notes: detail.notes ?? '',
    activateImmediately: true,
  };
}

export function ContractFormDialog({
  scope,
  open,
  onOpenChange,
  mode,
  employeeRefId,
  employmentRefId,
  targetContractRefId,
}: {
  scope: TenantQueryScope;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: ContractDialogMode;
  employeeRefId: string;
  employmentRefId: string;
  targetContractRefId: string | null;
}) {
  const [form, setForm] = useState<ContractFormState>(INITIAL_CONTRACT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/contracts',
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  const isEditing = mode === 'edit';
  const isRenewing = mode === 'renew';

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (mode === 'create') {
      setForm(INITIAL_CONTRACT_FORM);
    }
  }, [open, mode, targetContractRefId]);

  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getContractQueryOptions({ path: { refId: targetContractRefId ?? '' } }),
    ),
    enabled: Boolean(targetContractRefId && open && (isEditing || isRenewing)),
  });

  const serverValues = useMemo<ContractFormState | null>(() => {
    const detail = detailQuery.data;
    if (!targetContractRefId || !detail || detail.refId !== targetContractRefId) return null;
    return detailToFormState(detail, mode);
  }, [detailQuery.data, mode, targetContractRefId]);

  const draft = useEntityAutoDraft<ContractFormState>({
    draftKey: isRenewing ? 'hrm-contract-renew' : 'hrm-contract',
    open,
    editingRefId: isEditing || isRenewing ? targetContractRefId : null,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_CONTRACT_FORM,
    serverEditValues: serverValues,
    toastDescription: 'Unsaved contract draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    onOpenChange(false);
  };

  const createMutation = useMutation({
    ...createContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract created', failure: 'Failed to create contract' },
      finishSave,
    ),
  });

  const updateMutation = useMutation({
    ...updateContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract updated', failure: 'Failed to update contract' },
      finishSave,
    ),
  });

  const renewMutation = useMutation({
    ...renewContractMutationOptions(),
    ...mutationHandlers(
      { success: 'Contract renewed', failure: 'Failed to renew contract' },
      finishSave,
    ),
  });

  const setField = <K extends keyof ContractFormState>(key: K, value: ContractFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const contractTypeMeta = getContractTypeMeta(form.contractType);
  const requiresEndDate = Boolean(contractTypeMeta?.requiresEndDate);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const startIso = parseDateToUtcIso(form.startDate, false);
    const endIso = form.endDate.trim() ? parseDateToUtcIso(form.endDate, true) : null;
    const signedIso = form.signedDate.trim() ? parseDateToUtcIso(form.signedDate, false) : null;

    const fieldErrors: Record<string, string> = {};
    if (!startIso) fieldErrors.startDate = 'Enter a valid start date';
    if (requiresEndDate && !form.endDate.trim()) {
      fieldErrors.endDate = `End date is required for ${contractTypeMeta?.displayName ?? form.contractType} contracts`;
    } else if (form.endDate.trim() && !endIso) {
      fieldErrors.endDate = 'Enter a valid end date';
    }
    if (startIso && endIso && form.endDate < form.startDate) {
      fieldErrors.endDate = 'End date must be on or after start date';
    }
    if (form.signedDate.trim() && !signedIso) {
      fieldErrors.signedDate = 'Enter a valid signed date';
    }
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    const commonTerms = {
      contractType: form.contractType,
      startDate: startIso ?? '',
      endDate: endIso,
      signedDate: signedIso,
      probationDays: emptyToNull(form.probationDays),
      noticePeriodDays: emptyToNull(form.noticePeriodDays),
      baseSalary: emptyToNull(form.baseSalary),
      currency: emptyToNull(form.currency),
      payFrequency: emptyToNull(form.payFrequency),
      workSchedule: emptyToNull(form.workSchedule),
      workLocation: emptyToNull(form.workLocation),
      documentFileRefId: emptyToNull(form.documentFileRefId),
      notes: emptyToNull(form.notes),
    };

    if (isRenewing && targetContractRefId) {
      const res = validateWithZod(
        renewContractBodySchema,
        {
          ...commonTerms,
          newContractNumber: form.contractNumber.trim(),
        },
        ['newContractNumber', 'contractType'],
      );
      if (!res.success) {
        const mapped = { ...res.errors };
        if (mapped.newContractNumber) {
          mapped.contractNumber = mapped.newContractNumber;
        }
        setErrors(mapped);
        return;
      }
      renewMutation.mutate({ path: { refId: targetContractRefId }, body: res.data });
      return;
    }

    if (isEditing && targetContractRefId) {
      const res = validateWithZod(
        updateContractBodySchema,
        {
          ...commonTerms,
          contractNumber: form.contractNumber.trim(),
          employmentRefId,
        },
        ['contractNumber', 'contractType'],
      );
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: targetContractRefId }, body: res.data });
      return;
    }

    const res = validateWithZod(
      createContractBodySchema,
      {
        ...commonTerms,
        employeeRefId,
        employmentRefId,
        contractNumber: form.contractNumber.trim(),
        activateImmediately: form.activateImmediately,
      },
      ['contractNumber', 'contractType'],
    );
    if (!res.success) {
      setErrors(res.errors);
      return;
    }
    createMutation.mutate({ body: res.data });
  };

  const title = isRenewing
    ? 'Renew Employment Contract'
    : isEditing
      ? 'Edit Employment Contract'
      : 'New Employment Contract';

  return (
    <HrmFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Configure contract terms, duration, and compensation for this employment."
      onSubmit={handleSubmit}
      draft={draft}
      isEditing={isEditing || isRenewing}
      isSaving={createMutation.isPending || updateMutation.isPending || renewMutation.isPending}
      isLoadingDetail={detailQuery.isLoading}
      submitLabel={isRenewing ? 'Renew Contract' : isEditing ? 'Save Changes' : 'Create Contract'}
      maxWidthClassName="max-w-2xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <HrmFormField
          label={isRenewing ? 'New Contract Number' : 'Contract Number'}
          required
          error={errors.contractNumber}
        >
          <Input
            value={form.contractNumber}
            onChange={(e) => setField('contractNumber', e.target.value)}
            placeholder="CTR-2026-001"
            className="font-mono"
          />
        </HrmFormField>
        <HrmFormField label="Contract Type" required error={errors.contractType}>
          <ContractTypeSelect
            value={form.contractType}
            allowEmpty={false}
            onValueChange={(val) => setField('contractType', val)}
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <HrmFormField label="Start Date" required error={errors.startDate}>
          <Input
            type="date"
            value={form.startDate}
            onChange={(e) => setField('startDate', e.target.value)}
          />
        </HrmFormField>
        <HrmFormField label="End Date" required={requiresEndDate} error={errors.endDate}>
          <Input
            type="date"
            value={form.endDate}
            onChange={(e) => setField('endDate', e.target.value)}
          />
        </HrmFormField>
        <HrmFormField label="Signed Date" error={errors.signedDate}>
          <Input
            type="date"
            value={form.signedDate}
            onChange={(e) => setField('signedDate', e.target.value)}
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <HrmFormField label="Base Salary" error={errors.baseSalary}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={form.baseSalary}
            onChange={(e) => setField('baseSalary', e.target.value)}
            placeholder="50000"
            className="tabular"
          />
        </HrmFormField>
        <HrmFormField label="Currency" error={errors.currency}>
          <Input
            value={form.currency}
            onChange={(e) => setField('currency', e.target.value.toUpperCase())}
            placeholder="THB"
            maxLength={6}
            className="font-mono uppercase"
          />
        </HrmFormField>
        <HrmFormField label="Pay Frequency" error={errors.payFrequency}>
          <PayFrequencySelect
            value={form.payFrequency}
            onValueChange={(val) => setField('payFrequency', val)}
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <HrmFormField label="Probation (Days)" error={errors.probationDays}>
          <Input
            type="number"
            min={0}
            value={form.probationDays}
            onChange={(e) => setField('probationDays', e.target.value)}
            placeholder="119"
            className="tabular"
          />
        </HrmFormField>
        <HrmFormField label="Notice Period (Days)" error={errors.noticePeriodDays}>
          <Input
            type="number"
            min={0}
            value={form.noticePeriodDays}
            onChange={(e) => setField('noticePeriodDays', e.target.value)}
            placeholder="30"
            className="tabular"
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <HrmFormField label="Work Schedule" error={errors.workSchedule}>
          <Input
            value={form.workSchedule}
            onChange={(e) => setField('workSchedule', e.target.value)}
            placeholder="Mon–Fri 09:00–18:00"
          />
        </HrmFormField>
        <HrmFormField label="Work Location" error={errors.workLocation}>
          <Input
            value={form.workLocation}
            onChange={(e) => setField('workLocation', e.target.value)}
            placeholder="Bangkok HQ"
          />
        </HrmFormField>
      </div>

      <HrmFormField
        label="Document File Reference ID"
        error={errors.documentFileRefId}
        hint="Optional reference ID of the signed contract file."
      >
        <Input
          value={form.documentFileRefId}
          onChange={(e) => setField('documentFileRefId', e.target.value)}
          placeholder="Optional file refId"
          className="font-mono"
        />
      </HrmFormField>

      <HrmFormField label="Notes" error={errors.notes}>
        <Textarea
          rows={2}
          value={form.notes}
          onChange={(e) => setField('notes', e.target.value)}
        />
      </HrmFormField>

      {mode === 'create' ? (
        <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
          <div>
            <div className="text-xs font-medium text-foreground">Activate Immediately</div>
            <div className="text-[11px] text-muted-foreground">
              Activate and set as current contract upon creation.
            </div>
          </div>
          <Switch
            checked={form.activateImmediately}
            onCheckedChange={(checked) => setField('activateImmediately', checked)}
          />
        </div>
      ) : null}
    </HrmFormDialog>
  );
}
