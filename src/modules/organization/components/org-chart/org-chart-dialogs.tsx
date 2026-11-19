import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { getOrganizationUnitQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnit';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionSubtreeQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionSubtree';
import type { CreateOrganizationUnitRequest } from '@/core/api/generated/types/CreateOrganizationUnitRequest';
import type { CreatePositionRequest } from '@/core/api/generated/types/CreatePositionRequest';
import type { JobGradeLookupResponse } from '@/core/api/generated/types/JobGradeLookupResponse';
import type { JobLookupResponse } from '@/core/api/generated/types/JobLookupResponse';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { OrganizationUnitDetailResponse } from '@/core/api/generated/types/OrganizationUnitDetailResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { OrganizationUnitTypeLookupResponse } from '@/core/api/generated/types/OrganizationUnitTypeLookupResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { UpdateOrganizationUnitRequest } from '@/core/api/generated/types/UpdateOrganizationUnitRequest';
import type { UpdatePositionRequest } from '@/core/api/generated/types/UpdatePositionRequest';
import { createOrganizationUnitBodySchema } from '@/core/api/generated/zod/organizationUnits/createOrganizationUnitSchema';
import { updateOrganizationUnitBodySchema } from '@/core/api/generated/zod/organizationUnits/updateOrganizationUnitSchema';
import { createPositionBodySchema } from '@/core/api/generated/zod/positions/createPositionSchema';
import { updatePositionBodySchema } from '@/core/api/generated/zod/positions/updatePositionSchema';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Select } from '@/core/components/ui/select';
import {
  OrgFormDialog,
  OrgSwitchField,
  OrgTextareaField,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import {
  collectDescendantIds,
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { scopedQueryOptions, type OrgTenantScope } from '@/modules/organization/hooks/use-org-query';
import type {
  OrgChartDeleteTarget,
  PendingCanvasConnection,
} from '@/modules/organization/types/org-chart.types';
import { collectPositionSubordinateIds } from '@/modules/organization/utils/org-chart-graph';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveAncestorLegalEntity(
  parentRefId: string | null | undefined,
  allUnits: readonly OrganizationUnitSummaryResponse[],
): string {
  const byRefId = new Map(allUnits.map((u) => [u.refId, u]));
  const visited = new Set<string>();
  let currentId = parentRefId ?? null;

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const node = byRefId.get(currentId);
    if (!node) break;
    if (node.legalEntityRefId) return node.legalEntityRefId;
    currentId = node.parentRefId ?? null;
  }
  return '';
}

/* -------------------------------------------------------------------------- */
/* OU Create / Edit Dialog                                                    */
/* -------------------------------------------------------------------------- */

export interface OuChartFormState {
  code: string;
  name: string;
  intlName: string;
  typeRefId: string;
  parentRefId: string;
  legalEntityRefId: string;
  costCenterRefId: string;
  managerRefId: string;
  allowExternalManager: boolean;
  description: string;
}

export const INITIAL_OU_FORM: OuChartFormState = {
  code: '',
  name: '',
  intlName: '',
  typeRefId: '',
  parentRefId: '',
  legalEntityRefId: '',
  costCenterRefId: '',
  managerRefId: '',
  allowExternalManager: false,
  description: '',
};

const OU_REQUIRED_FIELDS = ['code', 'name', 'intlName', 'typeRefId'] as const;

function ouDetailToFormState(detail: OrganizationUnitDetailResponse): OuChartFormState {
  return {
    code: detail.code,
    name: detail.name,
    intlName: detail.intlName,
    typeRefId: detail.type.refId,
    parentRefId: detail.parentRefId ?? '',
    legalEntityRefId: detail.legalEntityRefId ?? '',
    costCenterRefId: detail.costCenterRefId ?? '',
    managerRefId: detail.managerRefId ?? '',
    allowExternalManager: false,
    description: detail.description ?? '',
  };
}

export interface OuDialogControllerState {
  open: boolean;
  editingRefId: string | null;
  prefillParentRefId: string;
  prefillLegalEntityRefId: string;
  initialValues: OuChartFormState;
}

interface OuChartFormDialogProps {
  scope: OrgTenantScope;
  state: OuDialogControllerState;
  onOpenChange: (open: boolean) => void;
  allOus: readonly OrganizationUnitSummaryResponse[];
  legalEntities: readonly LegalEntitySummaryResponse[];
  unitTypes: readonly OrganizationUnitTypeLookupResponse[];
  nonPoolPositions: readonly PositionSummaryResponse[];
  isSaving: boolean;
  onCreate: (body: CreateOrganizationUnitRequest, onDone: () => void) => void;
  onUpdate: (
    refId: string,
    body: UpdateOrganizationUnitRequest,
    onDone: () => void,
  ) => void;
}

export function OuChartFormDialog({
  scope,
  state,
  onOpenChange,
  allOus,
  legalEntities,
  unitTypes,
  nonPoolPositions,
  isSaving,
  onCreate,
  onUpdate,
}: OuChartFormDialogProps) {
  const [form, setForm] = useState<OuChartFormState>(state.initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const prefillRef = useRef<{ parentRefId?: string; legalEntityRefId?: string } | null>(null);

  const isEditing = Boolean(state.editingRefId);

  useEffect(() => {
    if (!state.open) return;
    setForm(state.initialValues);
    setErrors({});
    if (!state.editingRefId && (state.prefillParentRefId || state.prefillLegalEntityRefId)) {
      prefillRef.current = {
        parentRefId: state.prefillParentRefId || undefined,
        legalEntityRefId: state.prefillLegalEntityRefId || undefined,
      };
    } else {
      prefillRef.current = null;
    }
  }, [
    state.open,
    state.editingRefId,
    state.initialValues,
    state.prefillParentRefId,
    state.prefillLegalEntityRefId,
  ]);

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitQueryOptions({ path: { refId: state.editingRefId ?? '' } }),
    ),
    enabled: Boolean(state.editingRefId && state.open),
  });

  const serverEditValues = useMemo<OuChartFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!state.editingRefId || !detail || detail.refId !== state.editingRefId) return null;
    return ouDetailToFormState(detail);
  }, [state.editingRefId, editDetailQuery.data]);

  const setFormWithPrefill = useCallback((next: OuChartFormState) => {
    const prefill = prefillRef.current;
    if (prefill) {
      prefillRef.current = null;
      setForm({
        ...next,
        ...(prefill.parentRefId ? { parentRefId: prefill.parentRefId } : {}),
        ...(prefill.legalEntityRefId ? { legalEntityRefId: prefill.legalEntityRefId } : {}),
      });
      return;
    }
    setForm(next);
  }, []);

  const draft = useOrgAutoDraft<OuChartFormState>({
    draftKey: 'org-chart-ou',
    open: state.open,
    editingRefId: state.editingRefId,
    values: form,
    setValues: setFormWithPrefill,
    initialCreateValues: INITIAL_OU_FORM,
    serverEditValues,
    toastDescription: 'Unsaved organization unit draft restored from IndexedDB.',
  });

  const inheritedLegalEntityRefId = useMemo(
    () => resolveAncestorLegalEntity(form.parentRefId, allOus),
    [form.parentRefId, allOus],
  );
  const parentHasLegalEntity = Boolean(inheritedLegalEntityRefId);
  const effectiveLegalEntityRefId = parentHasLegalEntity
    ? inheritedLegalEntityRefId
    : form.legalEntityRefId;

  const costCentersQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: effectiveLegalEntityRefId || undefined,
          IsActive: true,
        },
      }),
    ),
    enabled: Boolean(effectiveLegalEntityRefId && state.open),
  });

  const blockedParentIds = useMemo(() => {
    if (!state.editingRefId) return new Set<string>();
    return collectDescendantIds(state.editingRefId, allOus);
  }, [state.editingRefId, allOus]);

  const availableParentOptions = useMemo(
    () => allOus.filter((ou) => !blockedParentIds.has(ou.refId)),
    [allOus, blockedParentIds],
  );

  const setField = <K extends keyof OuChartFormState>(key: K, value: OuChartFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const common = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      typeRefId: form.typeRefId,
      costCenterRefId: emptyToNull(form.costCenterRefId),
      description: emptyToNull(form.description),
    };

    const finish = () => {
      draft.clearAfterSubmit();
      onOpenChange(false);
    };

    if (state.editingRefId) {
      const res = validateWithZod(updateOrganizationUnitBodySchema, common, OU_REQUIRED_FIELDS);
      if (!res.success) return setErrors(res.errors);
      onUpdate(state.editingRefId, res.data, finish);
      return;
    }

    if (form.parentRefId && blockedParentIds.has(form.parentRefId)) {
      setErrors({ parentRefId: 'Circular parent reference is not allowed.' });
      return;
    }

    const res = validateWithZod(
      createOrganizationUnitBodySchema,
      {
        ...common,
        parentRefId: emptyToNull(form.parentRefId),
        legalEntityRefId: parentHasLegalEntity ? null : emptyToNull(form.legalEntityRefId),
        managerRefId: emptyToNull(form.managerRefId),
        allowExternalManager: form.allowExternalManager,
      },
      OU_REQUIRED_FIELDS,
    );
    if (!res.success) return setErrors(res.errors);
    onCreate(res.data, finish);
  };

  return (
    <OrgFormDialog
      open={state.open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Organization Unit' : 'Create Organization Unit'}
      description="Child units inherit legal entity from parent; cost centers scope to the same legal entity."
      onSubmit={handleSubmit}
      draft={draft}
      isEditing={isEditing}
      isSaving={isSaving}
      isLoadingDetail={editDetailQuery.isLoading}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <OrgTextField
          label="Code"
          required
          error={errors.code}
          value={form.code}
          onChange={(v) => setField('code', v)}
          placeholder="OU-ENG"
        />
        <FormField label="Unit Type" required error={errors.typeRefId}>
          <Select value={form.typeRefId} onChange={(e) => setField('typeRefId', e.target.value)}>
            <option value="">Select type…</option>
            {unitTypes.map((ut) => (
              <option key={ut.refId} value={ut.refId}>
                {ut.code} · {ut.name} (L{String(ut.level)})
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <OrgTextField
          label="Name"
          required
          error={errors.name}
          value={form.name}
          onChange={(v) => setField('name', v)}
        />
        <OrgTextField
          label="International Name"
          required
          error={errors.intlName}
          value={form.intlName}
          onChange={(v) => setField('intlName', v)}
        />
      </div>

      {!isEditing ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Parent OU" error={errors.parentRefId}>
            <Select
              value={form.parentRefId}
              onChange={(e) => {
                const nextParentId = e.target.value;
                const inheritedLe = resolveAncestorLegalEntity(nextParentId, allOus);
                setForm((f) => ({
                  ...f,
                  parentRefId: nextParentId,
                  legalEntityRefId: nextParentId ? inheritedLe || f.legalEntityRefId : f.legalEntityRefId,
                  costCenterRefId: '',
                }));
              }}
            >
              <option value="">None (Root)</option>
              {availableParentOptions.map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Legal Entity"
            error={errors.legalEntityRefId}
            hint={
              parentHasLegalEntity
                ? 'Inherited from parent OU (cannot override on child node).'
                : undefined
            }
          >
            <Select
              value={effectiveLegalEntityRefId}
              disabled={parentHasLegalEntity}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  legalEntityRefId: e.target.value,
                  costCenterRefId: '',
                }))
              }
            >
              <option value="">None</option>
              {legalEntities.map((le) => (
                <option key={le.refId} value={le.refId}>
                  {le.code} · {le.legalName}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      ) : null}

      <FormField
        label="Default Cost Center"
        error={errors.costCenterRefId}
        hint={
          effectiveLegalEntityRefId
            ? 'Filtered to cost centers in the same legal entity.'
            : 'Select a legal entity to choose a default cost center.'
        }
      >
        <Select
          value={form.costCenterRefId}
          disabled={!effectiveLegalEntityRefId}
          onChange={(e) => setField('costCenterRefId', e.target.value)}
        >
          <option value="">None</option>
          {(costCentersQuery.data?.items ?? []).map((cc) => (
            <option key={cc.refId} value={cc.refId}>
              {cc.code} · {cc.name}
            </option>
          ))}
        </Select>
      </FormField>

      {!isEditing ? (
        <>
          <FormField
            label="Manager Position (Non-Pool Only)"
            error={errors.managerRefId}
            hint="Only single-incumbent (non-pool) positions are selectable."
          >
            <Select value={form.managerRefId} onChange={(e) => setField('managerRefId', e.target.value)}>
              <option value="">Vacant</option>
              {nonPoolPositions.map((pos) => (
                <option key={pos.refId} value={pos.refId}>
                  {pos.code} · {pos.title}
                </option>
              ))}
            </Select>
          </FormField>

          <OrgSwitchField
            label="Allow External Manager"
            checked={form.allowExternalManager}
            onCheckedChange={(checked) => setField('allowExternalManager', checked)}
          />
        </>
      ) : null}

      <OrgTextareaField
        label="Description"
        rows={2}
        error={errors.description}
        value={form.description}
        onChange={(v) => setField('description', v)}
      />
    </OrgFormDialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Move OU Parent Dialog                                                      */
/* -------------------------------------------------------------------------- */

export function MoveOuParentDialog({
  target,
  allOus,
  isPending,
  onClose,
  onConfirm,
}: {
  target: OrganizationUnitSummaryResponse | null;
  allOus: readonly OrganizationUnitSummaryResponse[];
  isPending: boolean;
  onClose: () => void;
  onConfirm: (targetRefId: string, newParentRefId: string | null) => void;
}) {
  const [parentId, setParentId] = useState('');

  useEffect(() => {
    if (target) {
      setParentId(target.parentRefId ?? '');
    }
  }, [target]);

  const blockedIds = useMemo(() => {
    if (!target) return new Set<string>();
    return collectDescendantIds(target.refId, allOus);
  }, [target, allOus]);

  const options = useMemo(
    () => allOus.filter((ou) => !blockedIds.has(ou.refId)),
    [allOus, blockedIds],
  );

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Move Organization Unit</DialogTitle>
          <DialogDescription>
            Reparent <strong>{target?.code} · {target?.name}</strong>. Self and descendants are
            excluded to prevent circular hierarchy.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <FormField label="New Parent OU">
            <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">None (Promote to Root)</option>
              {options.map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!target) return;
              if (parentId && blockedIds.has(parentId)) {
                toast.error('Circular parent reference is not allowed');
                return;
              }
              onConfirm(target.refId, emptyToNull(parentId));
            }}
          >
            {isPending ? 'Moving…' : 'Move OU'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Position Create / Edit Dialog                                              */
/* -------------------------------------------------------------------------- */

export interface PositionChartFormState {
  legalEntityRefId: string;
  orgUnitRefId: string;
  jobRefId: string;
  jobGradeRefId: string;
  costCenterRefId: string;
  reportsToRefId: string;
  dottedLineRefId: string;
  code: string;
  title: string;
  intlTitle: string;
  headcount: string;
  isLeadership: boolean;
  isActive: boolean;
  description: string;
}

export const INITIAL_POSITION_FORM: PositionChartFormState = {
  legalEntityRefId: '',
  orgUnitRefId: '',
  jobRefId: '',
  jobGradeRefId: '',
  costCenterRefId: '',
  reportsToRefId: '',
  dottedLineRefId: '',
  code: '',
  title: '',
  intlTitle: '',
  headcount: '1',
  isLeadership: false,
  isActive: true,
  description: '',
};

const CREATE_POS_REQUIRED = [
  'legalEntityRefId',
  'orgUnitRefId',
  'jobRefId',
  'code',
  'title',
  'intlTitle',
] as const;
const UPDATE_POS_REQUIRED = [
  'orgUnitRefId',
  'jobRefId',
  'jobGradeRefId',
  'code',
  'title',
  'intlTitle',
] as const;

function positionDetailToFormState(detail: PositionDetailResponse): PositionChartFormState {
  return {
    legalEntityRefId: detail.legalEntityRefId,
    orgUnitRefId: detail.orgUnitRefId ?? '',
    jobRefId: detail.job.refId,
    jobGradeRefId: detail.jobGrade.refId,
    costCenterRefId: detail.costCenter?.refId ?? '',
    reportsToRefId: detail.reportsTo?.refId ?? '',
    dottedLineRefId: detail.dottedLine?.refId ?? '',
    code: detail.code,
    title: detail.title,
    intlTitle: detail.intlTitle,
    headcount: String(detail.headcount),
    isLeadership: detail.isLeadership,
    isActive: detail.isActive,
    description: detail.description ?? '',
  };
}

export interface PositionDialogControllerState {
  open: boolean;
  editingRefId: string | null;
  prefillLegalEntityRefId: string;
  prefillOrgUnitRefId: string;
  prefillReportsToRefId: string;
  initialValues: PositionChartFormState;
}

interface PositionChartFormDialogProps {
  scope: OrgTenantScope;
  state: PositionDialogControllerState;
  onOpenChange: (open: boolean) => void;
  legalEntities: readonly LegalEntitySummaryResponse[];
  allOus: readonly OrganizationUnitSummaryResponse[];
  allPositions: readonly PositionSummaryResponse[];
  jobs: readonly JobLookupResponse[];
  grades: readonly JobGradeLookupResponse[];
  isSaving: boolean;
  onCreate: (body: CreatePositionRequest, onDone: () => void) => void;
  onUpdate: (
    refId: string,
    body: UpdatePositionRequest,
    onDone: () => void,
  ) => void;
}

export function PositionChartFormDialog({
  scope,
  state,
  onOpenChange,
  legalEntities,
  allOus,
  allPositions,
  jobs,
  grades,
  isSaving,
  onCreate,
  onUpdate,
}: PositionChartFormDialogProps) {
  const [form, setForm] = useState<PositionChartFormState>(state.initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const prefillRef = useRef<{
    legalEntityRefId?: string;
    orgUnitRefId?: string;
    reportsToRefId?: string;
  } | null>(null);

  const isEditing = Boolean(state.editingRefId);

  useEffect(() => {
    if (!state.open) return;
    setForm(state.initialValues);
    setErrors({});
    if (
      !state.editingRefId &&
      (state.prefillLegalEntityRefId || state.prefillOrgUnitRefId || state.prefillReportsToRefId)
    ) {
      prefillRef.current = {
        legalEntityRefId: state.prefillLegalEntityRefId || undefined,
        orgUnitRefId: state.prefillOrgUnitRefId || undefined,
        reportsToRefId: state.prefillReportsToRefId || undefined,
      };
    } else {
      prefillRef.current = null;
    }
  }, [
    state.open,
    state.editingRefId,
    state.initialValues,
    state.prefillLegalEntityRefId,
    state.prefillOrgUnitRefId,
    state.prefillReportsToRefId,
  ]);

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionQueryOptions({ path: { refId: state.editingRefId ?? '' } }),
    ),
    enabled: Boolean(state.editingRefId && state.open),
  });

  const subtreeQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionSubtreeQueryOptions({
        path: { refId: state.editingRefId ?? '' },
        query: { IncludeInactive: true },
      }),
    ),
    enabled: Boolean(state.editingRefId && state.open),
  });

  const costCentersQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
        },
      }),
    ),
    enabled: Boolean(form.legalEntityRefId && state.open),
  });

  const serverEditValues = useMemo<PositionChartFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!state.editingRefId || !detail || detail.refId !== state.editingRefId) return null;
    return positionDetailToFormState(detail);
  }, [state.editingRefId, editDetailQuery.data]);

  const setFormWithPrefill = useCallback((next: PositionChartFormState) => {
    const prefill = prefillRef.current;
    if (prefill) {
      prefillRef.current = null;
      setForm({
        ...next,
        ...(prefill.legalEntityRefId ? { legalEntityRefId: prefill.legalEntityRefId } : {}),
        ...(prefill.orgUnitRefId ? { orgUnitRefId: prefill.orgUnitRefId } : {}),
        ...(prefill.reportsToRefId ? { reportsToRefId: prefill.reportsToRefId } : {}),
      });
      return;
    }
    setForm(next);
  }, []);

  const draft = useOrgAutoDraft<PositionChartFormState>({
    draftKey: 'org-chart-position',
    open: state.open,
    editingRefId: state.editingRefId,
    values: form,
    setValues: setFormWithPrefill,
    initialCreateValues: INITIAL_POSITION_FORM,
    serverEditValues,
    toastDescription: 'Unsaved position draft restored from IndexedDB.',
  });

  const scopedOus = useMemo(
    () =>
      allOus.filter(
        (ou) => !form.legalEntityRefId || ou.legalEntityRefId === form.legalEntityRefId,
      ),
    [allOus, form.legalEntityRefId],
  );

  const blockedReportingIds = useMemo(() => {
    if (!state.editingRefId) return new Set<string>();
    const blocked = collectPositionSubordinateIds(state.editingRefId, allPositions);
    for (const node of subtreeQuery.data ?? []) {
      blocked.add(node.refId);
    }
    return blocked;
  }, [state.editingRefId, allPositions, subtreeQuery.data]);

  const validReportsToOptions = useMemo(
    () =>
      allPositions.filter((pos) => {
        if (blockedReportingIds.has(pos.refId)) return false;
        if (form.orgUnitRefId) return pos.orgUnitRefId === form.orgUnitRefId;
        return false;
      }),
    [allPositions, blockedReportingIds, form.orgUnitRefId],
  );

  const validDottedLineOptions = useMemo(
    () =>
      allPositions.filter((pos) => {
        if (state.editingRefId && pos.refId === state.editingRefId) return false;
        if (form.reportsToRefId && pos.refId === form.reportsToRefId) return false;
        if (form.legalEntityRefId && pos.legalEntityRefId !== form.legalEntityRefId) return false;
        return true;
      }),
    [allPositions, state.editingRefId, form.reportsToRefId, form.legalEntityRefId],
  );

  const setField = <K extends keyof PositionChartFormState>(
    key: K,
    value: PositionChartFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.reportsToRefId && blockedReportingIds.has(form.reportsToRefId)) {
      setErrors({ reportsToRefId: 'Circular reporting line is not allowed.' });
      return;
    }
    if (
      form.dottedLineRefId &&
      ((state.editingRefId && form.dottedLineRefId === state.editingRefId) ||
        (form.reportsToRefId && form.dottedLineRefId === form.reportsToRefId))
    ) {
      setErrors({
        dottedLineRefId: 'Dotted-line manager cannot be self or the primary manager.',
      });
      return;
    }

    const numericHeadcount = Number(form.headcount);
    const existingDetail = editDetailQuery.data;
    const common = {
      orgUnitRefId: form.orgUnitRefId,
      jobRefId: form.jobRefId,
      code: form.code.trim(),
      title: form.title.trim(),
      intlTitle: form.intlTitle.trim(),
      costCenterRefId: emptyToNull(form.costCenterRefId),
      reportsToRefId: emptyToNull(form.reportsToRefId),
      dottedLineRefId: emptyToNull(form.dottedLineRefId),
      headcount: Number.isNaN(numericHeadcount) ? 1 : numericHeadcount,
      isLeadership: form.isLeadership,
      description: emptyToNull(form.description),
    };

    const finish = () => {
      draft.clearAfterSubmit();
      onOpenChange(false);
    };

    if (state.editingRefId) {
      const res = validateWithZod(
        updatePositionBodySchema,
        {
          ...common,
          jobGradeRefId: form.jobGradeRefId,
          taxBranchRefId: existingDetail?.taxBranchRefId ?? null,
          approvalLimit: existingDetail?.approvalLimit ?? null,
          approvalCurrency: existingDetail?.approvalCurrency ?? null,
          validFrom: existingDetail?.validFrom ?? null,
          validTo: existingDetail?.validTo ?? null,
        },
        UPDATE_POS_REQUIRED,
      );
      if (!res.success) return setErrors(res.errors);
      onUpdate(state.editingRefId, res.data, finish);
      return;
    }

    const res = validateWithZod(
      createPositionBodySchema,
      {
        ...common,
        legalEntityRefId: form.legalEntityRefId,
        jobGradeRefId: emptyToNull(form.jobGradeRefId),
        isActive: form.isActive,
      },
      CREATE_POS_REQUIRED,
    );
    if (!res.success) return setErrors(res.errors);
    onCreate(res.data, finish);
  };

  return (
    <OrgFormDialog
      open={state.open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Position' : 'Create Position'}
      description="Configure primary reporting (same OU, non-circular) and optional dotted-line twin reporting."
      onSubmit={handleSubmit}
      draft={draft}
      isEditing={isEditing}
      isSaving={isSaving}
      isLoadingDetail={editDetailQuery.isLoading}
      maxWidthClassName="max-w-xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Legal Entity" required error={errors.legalEntityRefId}>
          <Select
            value={form.legalEntityRefId}
            disabled={isEditing}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                legalEntityRefId: e.target.value,
                orgUnitRefId: '',
                costCenterRefId: '',
                reportsToRefId: '',
                dottedLineRefId: '',
              }))
            }
          >
            <option value="">Select legal entity…</option>
            {legalEntities.map((le) => (
              <option key={le.refId} value={le.refId}>
                {le.code} · {le.legalName}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Organization Unit" required error={errors.orgUnitRefId}>
          <Select
            value={form.orgUnitRefId}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                orgUnitRefId: e.target.value,
                reportsToRefId: '',
              }))
            }
          >
            <option value="">Select OU…</option>
            {scopedOus.map((ou) => (
              <option key={ou.refId} value={ou.refId}>
                {ou.code} · {ou.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <OrgTextField
          label="Code"
          required
          error={errors.code}
          value={form.code}
          onChange={(v) => setField('code', v)}
          placeholder="POS-ENG-01"
        />
        <OrgTextField
          label="Headcount"
          required
          type="number"
          min={1}
          error={errors.headcount}
          value={form.headcount}
          onChange={(v) => setField('headcount', v)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <OrgTextField
          label="Title"
          required
          error={errors.title}
          value={form.title}
          onChange={(v) => setField('title', v)}
        />
        <OrgTextField
          label="International Title"
          required
          error={errors.intlTitle}
          value={form.intlTitle}
          onChange={(v) => setField('intlTitle', v)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Job" required error={errors.jobRefId}>
          <Select value={form.jobRefId} onChange={(e) => setField('jobRefId', e.target.value)}>
            <option value="">Select job…</option>
            {jobs.map((j) => (
              <option key={j.refId} value={j.refId}>
                {j.code} · {j.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Job Grade" required={isEditing} error={errors.jobGradeRefId}>
          <Select
            value={form.jobGradeRefId}
            onChange={(e) => setField('jobGradeRefId', e.target.value)}
          >
            <option value="">Use job default</option>
            {grades.map((g) => (
              <option key={g.refId} value={g.refId}>
                {g.code} · {g.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Primary Reports To (Same OU)"
          error={errors.reportsToRefId}
          hint="Only non-circular positions in the same OU."
        >
          <Select
            value={form.reportsToRefId}
            disabled={!form.orgUnitRefId}
            onChange={(e) => {
              const nextReportsTo = e.target.value;
              setForm((f) => ({
                ...f,
                reportsToRefId: nextReportsTo,
                dottedLineRefId: f.dottedLineRefId === nextReportsTo ? '' : f.dottedLineRefId,
              }));
            }}
          >
            <option value="">None (Top-level in OU)</option>
            {validReportsToOptions.map((pos) => (
              <option key={pos.refId} value={pos.refId}>
                {pos.code} · {pos.title}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Dotted-Line Manager"
          error={errors.dottedLineRefId}
          hint="Renders a secondary Dotted-Line twin node under this manager."
        >
          <Select
            value={form.dottedLineRefId}
            onChange={(e) => setField('dottedLineRefId', e.target.value)}
          >
            <option value="">None</option>
            {validDottedLineOptions.map((pos) => (
              <option key={pos.refId} value={pos.refId}>
                {pos.code} · {pos.title}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField label="Cost Center" error={errors.costCenterRefId}>
        <Select
          value={form.costCenterRefId}
          disabled={!form.legalEntityRefId}
          onChange={(e) => setField('costCenterRefId', e.target.value)}
        >
          <option value="">Inherit from OU</option>
          {(costCentersQuery.data?.items ?? []).map((cc) => (
            <option key={cc.refId} value={cc.refId}>
              {cc.code} · {cc.name}
            </option>
          ))}
        </Select>
      </FormField>

      <OrgTextareaField
        label="Description"
        rows={2}
        error={errors.description}
        value={form.description}
        onChange={(v) => setField('description', v)}
      />

      <div className="grid gap-2 sm:grid-cols-2">
        <OrgSwitchField
          label="Leadership Position"
          checked={form.isLeadership}
          onCheckedChange={(checked) => setField('isLeadership', checked)}
        />
        {!isEditing ? (
          <OrgSwitchField
            label="Active"
            checked={form.isActive}
            onCheckedChange={(checked) => setField('isActive', checked)}
          />
        ) : null}
      </div>
    </OrgFormDialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Quick Move Reporting Line Dialog                                           */
/* -------------------------------------------------------------------------- */

export function MovePositionReportingDialog({
  scope,
  target,
  allOus,
  allPositions,
  initialDottedLineRefId,
  isPending,
  onClose,
  onConfirm,
}: {
  scope: OrgTenantScope;
  target: PositionSummaryResponse | null;
  allOus: readonly OrganizationUnitSummaryResponse[];
  allPositions: readonly PositionSummaryResponse[];
  initialDottedLineRefId: string | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    positionRefId: string;
    orgUnitRefId: string;
    reportsToRefId: string | null;
    dottedLineRefId: string | null;
  }) => void;
}) {
  const [orgUnitRefId, setOrgUnitRefId] = useState('');
  const [reportsToRefId, setReportsToRefId] = useState('');
  const [dottedLineRefId, setDottedLineRefId] = useState('');

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: target?.refId ?? '' } })),
    enabled: Boolean(target),
  });

  const subtreeQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionSubtreeQueryOptions({
        path: { refId: target?.refId ?? '' },
        query: { IncludeInactive: true },
      }),
    ),
    enabled: Boolean(target),
  });

  useEffect(() => {
    if (!target) return;
    setOrgUnitRefId(target.orgUnitRefId ?? '');
    setReportsToRefId(target.reportsToRefId ?? '');
    setDottedLineRefId(initialDottedLineRefId ?? '');
  }, [target, initialDottedLineRefId]);

  useEffect(() => {
    if (!target || !detailQuery.data || detailQuery.data.refId !== target.refId) return;
    setOrgUnitRefId(detailQuery.data.orgUnitRefId ?? '');
    setReportsToRefId(detailQuery.data.reportsTo?.refId ?? '');
    setDottedLineRefId(detailQuery.data.dottedLine?.refId ?? '');
  }, [target, detailQuery.data]);

  const blockedIds = useMemo(() => {
    if (!target) return new Set<string>();
    const blocked = collectPositionSubordinateIds(target.refId, allPositions);
    for (const node of subtreeQuery.data ?? []) {
      blocked.add(node.refId);
    }
    return blocked;
  }, [target, allPositions, subtreeQuery.data]);

  const scopedOus = useMemo(
    () =>
      allOus.filter(
        (ou) => !target?.legalEntityRefId || ou.legalEntityRefId === target.legalEntityRefId,
      ),
    [allOus, target?.legalEntityRefId],
  );

  const primaryManagerOptions = useMemo(
    () =>
      allPositions.filter(
        (pos) =>
          !blockedIds.has(pos.refId) &&
          Boolean(orgUnitRefId) &&
          pos.orgUnitRefId === orgUnitRefId,
      ),
    [allPositions, blockedIds, orgUnitRefId],
  );

  const dottedManagerOptions = useMemo(
    () =>
      allPositions.filter(
        (pos) =>
          pos.refId !== target?.refId &&
          pos.refId !== reportsToRefId &&
          (!target?.legalEntityRefId || pos.legalEntityRefId === target.legalEntityRefId),
      ),
    [allPositions, target?.refId, target?.legalEntityRefId, reportsToRefId],
  );

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Move Reporting Line</DialogTitle>
          <DialogDescription>
            Adjust Organization Unit, Primary reporting line, or Dotted-Line manager for{' '}
            <strong>
              {target?.code} · {target?.title}
            </strong>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField
            label="Organization Unit"
            required
            hint="Changing OU resets Primary Reports To because direct reporting stays within the same OU."
          >
            <Select
              value={orgUnitRefId}
              onChange={(e) => {
                const nextOu = e.target.value;
                setOrgUnitRefId(nextOu);
                const currentManager = allPositions.find((p) => p.refId === reportsToRefId);
                if (currentManager && currentManager.orgUnitRefId !== nextOu) {
                  setReportsToRefId('');
                }
              }}
            >
              <option value="">Select OU…</option>
              {scopedOus.map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Primary Reports To (Same OU)"
            hint="Subordinates and circular targets are excluded."
          >
            <Select
              value={reportsToRefId}
              disabled={!orgUnitRefId}
              onChange={(e) => {
                const nextPrimary = e.target.value;
                setReportsToRefId(nextPrimary);
                if (nextPrimary && nextPrimary === dottedLineRefId) {
                  setDottedLineRefId('');
                }
              }}
            >
              <option value="">None (Top-level in OU)</option>
              {primaryManagerOptions.map((pos) => (
                <option key={pos.refId} value={pos.refId}>
                  {pos.code} · {pos.title}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Dotted-Line Manager"
            hint="Optional secondary reporting relationship (renders a twin node)."
          >
            <Select
              value={dottedLineRefId}
              onChange={(e) => setDottedLineRefId(e.target.value)}
            >
              <option value="">None</option>
              {dottedManagerOptions.map((pos) => (
                <option key={pos.refId} value={pos.refId}>
                  {pos.code} · {pos.title}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPending || !orgUnitRefId || detailQuery.isLoading}
            onClick={() => {
              if (!target || !orgUnitRefId) return;
              if (reportsToRefId && blockedIds.has(reportsToRefId)) {
                toast.error('Circular reporting line is not allowed');
                return;
              }
              onConfirm({
                positionRefId: target.refId,
                orgUnitRefId,
                reportsToRefId: emptyToNull(reportsToRefId),
                dottedLineRefId: emptyToNull(dottedLineRefId),
              });
            }}
          >
            {isPending ? 'Saving…' : 'Update Reporting Line'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Canvas Drag-to-Connect Confirmation Dialog                                 */
/* -------------------------------------------------------------------------- */

export function CanvasConnectionConfirmDialog({
  pending,
  ouMap,
  positionMap,
  isPending,
  onClose,
  onConfirm,
}: {
  pending: PendingCanvasConnection | null;
  ouMap: ReadonlyMap<string, OrganizationUnitSummaryResponse>;
  positionMap: ReadonlyMap<string, PositionSummaryResponse>;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  let title = 'Confirm Hierarchy Change';
  let description = '';
  let warningNote = '';

  if (pending?.kind === 'move-ou') {
    const parent = ouMap.get(pending.sourceParentOuRefId);
    const child = ouMap.get(pending.targetChildOuRefId);
    title = 'Move Organization Unit Parent';
    description = `Reparent "${child?.code ?? ''} · ${child?.name ?? ''}" under "${parent?.code ?? ''} · ${parent?.name ?? ''}"?`;
  } else if (pending?.kind === 'move-position-primary') {
    const manager = positionMap.get(pending.managerPosRefId);
    const sub = positionMap.get(pending.subordinatePosRefId);
    const targetOu = ouMap.get(pending.targetOrgUnitRefId);
    title = 'Move Primary Reporting Line';
    description = `Set "${sub?.code ?? ''} · ${sub?.title ?? ''}" to report directly to "${manager?.code ?? ''} · ${manager?.title ?? ''}"?`;
    if (pending.requiresOuMove) {
      warningNote = `Note: "${sub?.code ?? ''}" is currently in another OU and will also move into "${targetOu?.code ?? ''} · ${targetOu?.name ?? ''}" to satisfy same-OU direct reporting.`;
    }
  } else if (pending?.kind === 'move-position-dotted') {
    const manager = positionMap.get(pending.dottedManagerPosRefId);
    const sub = positionMap.get(pending.subordinatePosRefId);
    title = 'Assign Dotted-Line Reporting';
    description = `Add dotted-line reporting from "${sub?.code ?? ''} · ${sub?.title ?? ''}" to "${manager?.code ?? ''} · ${manager?.title ?? ''}"?`;
    warningNote =
      'A secondary Dotted-Line twin node will appear under the dotted-line manager while the Primary node stays in its home reporting line.';
  }

  return (
    <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {warningNote ? (
          <div className="rounded-lg border border-border/80 bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            {warningNote}
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Updating…' : 'Confirm Move'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared Delete Confirmation Wrapper                                         */
/* -------------------------------------------------------------------------- */

export function OrgChartDeleteDialog({
  target,
  isPending,
  onClose,
  onConfirm,
}: {
  target: OrgChartDeleteTarget | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (target: OrgChartDeleteTarget) => void;
}) {
  const label = target?.kind === 'ou' ? 'Organization Unit' : 'Position';
  return (
    <ConfirmActionDialog
      open={Boolean(target)}
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${label}`}
      description={`Delete "${target?.name ?? ''}" (${target?.code ?? ''})?`}
      confirmLabel="Delete"
      destructive
      isPending={isPending}
      onConfirm={() => {
        if (target) onConfirm(target);
      }}
    />
  );
}
