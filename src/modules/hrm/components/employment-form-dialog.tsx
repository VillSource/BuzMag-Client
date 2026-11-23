import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getEmployeeContractsQueryOptions } from '@/core/api/generated/hooks/contracts/useGetEmployeeContracts';
import { assignEmploymentMutationOptions } from '@/core/api/generated/hooks/employments/useAssignEmployment';
import { getEmploymentQueryOptions } from '@/core/api/generated/hooks/employments/useGetEmployment';
import { updateEmploymentMutationOptions } from '@/core/api/generated/hooks/employments/useUpdateEmployment';
import type { EmploymentDetailResponse } from '@/core/api/generated/types/EmploymentDetailResponse';
import type { EmploymentSummaryResponse } from '@/core/api/generated/types/EmploymentSummaryResponse';
import { assignEmploymentBodySchema } from '@/core/api/generated/zod/employments/assignEmploymentSchema';
import { updateEmploymentBodySchema } from '@/core/api/generated/zod/employments/updateEmploymentSchema';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  EmployeeLookupSelect,
  EmploymentAssignmentTypeSelect,
  getEmploymentAssignmentTypeMeta,
  LegalEntitySelect,
  LookupSelect,
  OrgUnitSelect,
  PositionSelect,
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

export interface EmploymentFormState {
  employeeRefId: string;
  positionRefId: string;
  assignmentType: string;
  isPrimary: boolean;
  endExistingPrimary: boolean;
  ftePercentage: string;
  effectiveFrom: string;
  effectiveTo: string;
  contractRefId: string;
  reason: string;
}

export const INITIAL_EMPLOYMENT_FORM: EmploymentFormState = {
  employeeRefId: '',
  positionRefId: '',
  assignmentType: 'PRIMARY',
  isPrimary: true,
  endExistingPrimary: false,
  ftePercentage: '100',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
  contractRefId: '',
  reason: '',
};

export function employmentSummaryToFormState(item: EmploymentSummaryResponse): EmploymentFormState {
  return {
    employeeRefId: item.employeeRefId,
    positionRefId: item.positionRefId,
    assignmentType: item.assignmentType,
    isPrimary: item.isPrimary,
    endExistingPrimary: false,
    ftePercentage: String(item.ftePercentage),
    effectiveFrom: isoToDateInput(item.effectiveFrom),
    effectiveTo: isoToDateInput(item.effectiveTo),
    contractRefId: item.activeContractRefId ?? '',
    reason: '',
  };
}

function employmentDetailToFormState(detail: EmploymentDetailResponse): EmploymentFormState {
  return {
    employeeRefId: detail.employeeRefId,
    positionRefId: detail.positionRefId,
    assignmentType: detail.assignmentType,
    isPrimary: detail.isPrimary,
    endExistingPrimary: false,
    ftePercentage: String(detail.ftePercentage),
    effectiveFrom: isoToDateInput(detail.effectiveFrom),
    effectiveTo: isoToDateInput(detail.effectiveTo),
    contractRefId: detail.activeContract?.refId ?? '',
    reason: detail.reason ?? '',
  };
}

const CREATE_REQUIRED = ['employeeRefId', 'positionRefId', 'assignmentType'] as const;
const UPDATE_REQUIRED = ['assignmentType'] as const;

export function EmploymentFormDialog({
  scope,
  open,
  onOpenChange,
  editingRefId,
  initialSeed,
  onDraftBadgeChange,
}: {
  scope: TenantQueryScope;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRefId: string | null;
  initialSeed?: EmploymentFormState | null;
  onDraftBadgeChange?: (hasDraft: boolean) => void;
}) {
  const [form, setForm] = useState<EmploymentFormState>(INITIAL_EMPLOYMENT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [positionLegalEntityFilter, setPositionLegalEntityFilter] = useState('');
  const [positionOuFilter, setPositionOuFilter] = useState('');
  const mutationHandlers = useHrmMutationHandlers([
    '/api/v1/employee-directory/employments',
    '/api/v1/employee-directory/employees',
  ]);

  const isEditing = Boolean(editingRefId);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setPositionLegalEntityFilter('');
    setPositionOuFilter('');
    setForm(initialSeed ?? INITIAL_EMPLOYMENT_FORM);
  }, [open, editingRefId, initialSeed]);

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getEmploymentQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && open),
  });

  const employeeContractsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getEmployeeContractsQueryOptions({
        path: { employeeRefId: form.employeeRefId },
        query: { activeOnly: false },
      }),
    ),
    enabled: Boolean(!isEditing && open && form.employeeRefId),
  });

  const serverEditValues = useMemo<EmploymentFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return employmentDetailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useEntityAutoDraft<EmploymentFormState>({
    draftKey: 'hrm-employment',
    open,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_EMPLOYMENT_FORM,
    serverEditValues,
    toastDescription: 'Unsaved employment assignment draft restored from IndexedDB.',
  });

  useEffect(() => {
    onDraftBadgeChange?.(draft.hasCreateDraft);
  }, [draft.hasCreateDraft, onDraftBadgeChange]);

  const finishSave = () => {
    draft.clearAfterSubmit();
    onOpenChange(false);
  };

  const assignMutation = useMutation({
    ...assignEmploymentMutationOptions(),
    ...mutationHandlers(
      { success: 'Employment assigned', failure: 'Failed to assign employment' },
      finishSave,
    ),
  });

  const updateMutation = useMutation({
    ...updateEmploymentMutationOptions(),
    ...mutationHandlers(
      { success: 'Employment updated', failure: 'Failed to update employment' },
      finishSave,
    ),
  });

  const setField = <K extends keyof EmploymentFormState>(key: K, value: EmploymentFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const assignmentMeta = getEmploymentAssignmentTypeMeta(form.assignmentType);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const effectiveFromIso = parseDateToUtcIso(form.effectiveFrom, false);
    const effectiveToIso = form.effectiveTo.trim()
      ? parseDateToUtcIso(form.effectiveTo, true)
      : null;

    const dateErrors: Record<string, string> = {};
    if (!effectiveFromIso) dateErrors.effectiveFrom = 'Enter a valid effective start date';
    if (form.effectiveTo.trim() && !effectiveToIso) {
      dateErrors.effectiveTo = 'Enter a valid effective end date';
    }
    if (effectiveFromIso && effectiveToIso && form.effectiveTo < form.effectiveFrom) {
      dateErrors.effectiveTo = 'Effective end date must be on or after start date';
    }
    const numericFte = Number(form.ftePercentage);
    if (Number.isNaN(numericFte) || numericFte <= 0 || numericFte > 100) {
      dateErrors.ftePercentage = 'FTE must be between 1 and 100';
    }
    if (Object.keys(dateErrors).length > 0) {
      setErrors(dateErrors);
      return;
    }

    const common = {
      assignmentType: form.assignmentType,
      isPrimary: form.isPrimary,
      effectiveFrom: effectiveFromIso ?? '',
      effectiveTo: effectiveToIso,
      ftePercentage: numericFte,
      reason: emptyToNull(form.reason),
    };

    if (editingRefId) {
      const res = validateWithZod(updateEmploymentBodySchema, common, UPDATE_REQUIRED);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        assignEmploymentBodySchema,
        {
          ...common,
          employeeRefId: form.employeeRefId,
          positionRefId: form.positionRefId,
          endExistingPrimary: form.isPrimary ? form.endExistingPrimary : false,
          contractRefId: emptyToNull(form.contractRefId),
        },
        CREATE_REQUIRED,
      );
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      assignMutation.mutate({ body: res.data });
    }
  };

  const editDetail = editDetailQuery.data;

  return (
    <HrmFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Employment Assignment' : 'Assign Employment Position'}
      description="Link an employee to an organizational position, assignment type, FTE %, and optional contract."
      onSubmit={handleSubmit}
      draft={draft}
      isEditing={isEditing}
      isSaving={assignMutation.isPending || updateMutation.isPending}
      isLoadingDetail={editDetailQuery.isLoading}
      submitLabel={isEditing ? 'Save Changes' : 'Assign Employment'}
    >
      {isEditing && editDetail ? (
        <div className="rounded-lg border border-border/70 bg-muted/25 p-3 text-xs space-y-1">
          <div className="font-semibold text-foreground">
            {editDetail.employeeCode} · {editDetail.employeeFullName}
          </div>
          <div className="text-muted-foreground">
            Position: <span className="font-mono">{editDetail.positionCode}</span> ·{' '}
            {editDetail.positionTitle}
          </div>
        </div>
      ) : (
        <>
          <HrmFormField label="Employee" required error={errors.employeeRefId}>
            <EmployeeLookupSelect
              value={form.employeeRefId}
              allowClear={false}
              onValueChange={(val, emp) => {
                setField('employeeRefId', val);
                setField('contractRefId', '');
                if (emp?.legalEntityRefId) {
                  setPositionLegalEntityFilter(emp.legalEntityRefId);
                  setPositionOuFilter('');
                }
              }}
            />
          </HrmFormField>

          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Position Scope Filter (Optional)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <HrmFormField label="Filter by Legal Entity">
                <LegalEntitySelect
                  value={positionLegalEntityFilter}
                  emptyLabel="All legal entities"
                  onValueChange={(val) => {
                    setPositionLegalEntityFilter(val);
                    setPositionOuFilter('');
                  }}
                />
              </HrmFormField>
              <HrmFormField label="Filter by Organization Unit">
                <OrgUnitSelect
                  value={positionOuFilter}
                  legalEntityRefId={positionLegalEntityFilter || undefined}
                  emptyLabel="All organization units"
                  onValueChange={setPositionOuFilter}
                />
              </HrmFormField>
            </div>
            <HrmFormField label="Target Position" required error={errors.positionRefId}>
              <PositionSelect
                value={form.positionRefId}
                legalEntityRefId={positionLegalEntityFilter || undefined}
                orgUnitRefId={positionOuFilter || undefined}
                activeOnly
                onValueChange={(val) => setField('positionRefId', val)}
              />
            </HrmFormField>
          </div>
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <HrmFormField
          label="Assignment Type"
          required
          error={errors.assignmentType}
          hint={
            assignmentMeta
              ? assignmentMeta.consumesHeadcount
                ? 'Consumes position headcount.'
                : 'Acting role — does not consume headcount.'
              : undefined
          }
        >
          <EmploymentAssignmentTypeSelect
            value={form.assignmentType}
            allowEmpty={false}
            onValueChange={(val) => setField('assignmentType', val)}
          />
        </HrmFormField>

        <HrmFormField label="FTE Percentage (%)" required error={errors.ftePercentage}>
          <Input
            type="number"
            min={1}
            max={100}
            step="0.5"
            value={form.ftePercentage}
            onChange={(e) => setField('ftePercentage', e.target.value)}
            className="tabular"
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <HrmFormField label="Effective From" required error={errors.effectiveFrom}>
          <Input
            type="date"
            value={form.effectiveFrom}
            onChange={(e) => setField('effectiveFrom', e.target.value)}
          />
        </HrmFormField>
        <HrmFormField label="Effective To" error={errors.effectiveTo}>
          <Input
            type="date"
            value={form.effectiveTo}
            onChange={(e) => setField('effectiveTo', e.target.value)}
          />
        </HrmFormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
          <div>
            <div className="text-xs font-medium text-foreground">Primary Assignment</div>
            <div className="text-[11px] text-muted-foreground">
              Designate as the employee&apos;s main position.
            </div>
          </div>
          <Switch
            checked={form.isPrimary}
            onCheckedChange={(checked) => setField('isPrimary', checked)}
          />
        </div>

        {!isEditing && form.isPrimary ? (
          <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
            <div>
              <div className="text-xs font-medium text-foreground">End Existing Primary</div>
              <div className="text-[11px] text-muted-foreground">
                Automatically close prior primary employment.
              </div>
            </div>
            <Switch
              checked={form.endExistingPrimary}
              onCheckedChange={(checked) => setField('endExistingPrimary', checked)}
            />
          </div>
        ) : null}
      </div>

      {!isEditing ? (
        <HrmFormField
          label="Map Existing Contract (Optional)"
          error={errors.contractRefId}
          hint="Available contracts for the selected employee."
        >
          <LookupSelect
            value={form.contractRefId}
            disabled={!form.employeeRefId}
            isLoading={employeeContractsQuery.isLoading}
            emptyLabel={form.employeeRefId ? 'None (Map later)' : 'Select an employee first…'}
            options={(employeeContractsQuery.data ?? []).map((c) => ({
              value: c.refId,
              label: `${c.contractNumber} · ${c.contractType} (${c.status})`,
            }))}
            onValueChange={(val) => setField('contractRefId', val)}
          />
        </HrmFormField>
      ) : null}

      <HrmFormField label="Reason / Note" error={errors.reason}>
        <Textarea
          rows={2}
          value={form.reason}
          onChange={(e) => setField('reason', e.target.value)}
          placeholder="Promotion, transfer, acting assignment…"
        />
      </HrmFormField>
    </HrmFormDialog>
  );
}
