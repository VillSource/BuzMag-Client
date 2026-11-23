import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createEmployeeProfileMutationOptions } from '@/core/api/generated/hooks/employees/useCreateEmployeeProfile';
import { getEmployeeQueryOptions } from '@/core/api/generated/hooks/employees/useGetEmployee';
import { updateEmployeeMutationOptions } from '@/core/api/generated/hooks/employees/useUpdateEmployee';
import type { EmployeeDetailResponse } from '@/core/api/generated/types/EmployeeDetailResponse';
import type { EmployeeSummaryResponse } from '@/core/api/generated/types/EmployeeSummaryResponse';
import { createEmployeeProfileBodySchema } from '@/core/api/generated/zod/employees/createEmployeeProfileSchema';
import { updateEmployeeBodySchema } from '@/core/api/generated/zod/employees/updateEmployeeSchema';
import { scopedQueryOptions, type TenantQueryScope } from '@/core/api/scoped-query';
import {
  EmployeeStatusSelect,
  EmploymentTypeSelect,
  GenderSelect,
  LegalEntitySelect,
  UserAccountSelect,
} from '@/core/components/lookups';
import { Input } from '@/core/components/ui/input';
import { Switch } from '@/core/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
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

export interface EmployeeFormState {
  legalEntityRefId: string;
  employeeCode: string;
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  internationalTitle: string;
  internationalFirstName: string;
  internationalMiddleName: string;
  internationalLastName: string;
  nickname: string;
  workEmail: string;
  personalEmail: string;
  workPhone: string;
  mobilePhone: string;
  avatarUrl: string;
  employmentType: string;
  status: string;
  hireDate: string;
  probationEndDate: string;
  userId: string;
  isActive: boolean;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  nationalId: string;
  passportNumber: string;
  rawAddress: string;
  houseNo: string;
  building: string;
  moo: string;
  soi: string;
  road: string;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  country: string;
  emergencyContactName: string;
  emergencyContactRelationship: string;
  emergencyContactPhone: string;
}

export const INITIAL_EMPLOYEE_FORM: EmployeeFormState = {
  legalEntityRefId: '',
  employeeCode: '',
  title: '',
  firstName: '',
  middleName: '',
  lastName: '',
  internationalTitle: '',
  internationalFirstName: '',
  internationalMiddleName: '',
  internationalLastName: '',
  nickname: '',
  workEmail: '',
  personalEmail: '',
  workPhone: '',
  mobilePhone: '',
  avatarUrl: '',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  hireDate: new Date().toISOString().slice(0, 10),
  probationEndDate: '',
  userId: '',
  isActive: true,
  dateOfBirth: '',
  gender: 'UNSPECIFIED',
  nationality: '',
  nationalId: '',
  passportNumber: '',
  rawAddress: '',
  houseNo: '',
  building: '',
  moo: '',
  soi: '',
  road: '',
  subDistrict: '',
  district: '',
  province: '',
  postalCode: '',
  country: '',
  emergencyContactName: '',
  emergencyContactRelationship: '',
  emergencyContactPhone: '',
};

export function employeeSummaryToFormState(item: EmployeeSummaryResponse): EmployeeFormState {
  return {
    ...INITIAL_EMPLOYEE_FORM,
    legalEntityRefId: item.legalEntityRefId,
    employeeCode: item.employeeCode,
    title: item.title,
    firstName: item.firstName,
    middleName: item.middleName ?? '',
    lastName: item.lastName,
    internationalTitle: item.internationalTitle,
    internationalFirstName: item.internationalFirstName,
    internationalMiddleName: item.internationalMiddleName ?? '',
    internationalLastName: item.internationalLastName,
    nickname: item.nickname ?? '',
    workEmail: item.workEmail,
    workPhone: item.workPhone ?? '',
    avatarUrl: item.avatarUrl ?? '',
    employmentType: item.employmentType,
    status: item.status,
    hireDate: isoToDateInput(item.hireDate),
    userId: item.userId ?? '',
    isActive: item.isActive,
  };
}

function employeeDetailToFormState(detail: EmployeeDetailResponse): EmployeeFormState {
  const addr = detail.address ?? {};
  return {
    legalEntityRefId: detail.legalEntityRefId,
    employeeCode: detail.employeeCode,
    title: detail.title,
    firstName: detail.firstName,
    middleName: detail.middleName ?? '',
    lastName: detail.lastName,
    internationalTitle: detail.internationalTitle,
    internationalFirstName: detail.internationalFirstName,
    internationalMiddleName: detail.internationalMiddleName ?? '',
    internationalLastName: detail.internationalLastName,
    nickname: detail.nickname ?? '',
    workEmail: detail.workEmail,
    personalEmail: detail.personalEmail ?? '',
    workPhone: detail.workPhone ?? '',
    mobilePhone: detail.mobilePhone ?? '',
    avatarUrl: detail.avatarUrl ?? '',
    employmentType: detail.employmentType,
    status: detail.status,
    hireDate: isoToDateInput(detail.hireDate),
    probationEndDate: isoToDateInput(detail.probationEndDate),
    userId: detail.userId ?? '',
    isActive: detail.isActive,
    dateOfBirth: isoToDateInput(detail.dateOfBirth),
    gender: detail.gender || 'UNSPECIFIED',
    nationality: detail.nationality ?? '',
    nationalId: detail.nationalId ?? '',
    passportNumber: detail.passportNumber ?? '',
    rawAddress: addr.rawAddress ?? '',
    houseNo: addr.houseNo ?? '',
    building: addr.building ?? '',
    moo: addr.moo ?? '',
    soi: addr.soi ?? '',
    road: addr.road ?? '',
    subDistrict: addr.subDistrict ?? '',
    district: addr.district ?? '',
    province: addr.province ?? '',
    postalCode: addr.postalCode ?? '',
    country: addr.country ?? '',
    emergencyContactName: detail.emergencyContactName ?? '',
    emergencyContactRelationship: detail.emergencyContactRelationship ?? '',
    emergencyContactPhone: detail.emergencyContactPhone ?? '',
  };
}

const GENERAL_ERROR_KEYS = new Set([
  'legalEntityRefId',
  'employeeCode',
  'title',
  'firstName',
  'middleName',
  'lastName',
  'internationalTitle',
  'internationalFirstName',
  'internationalMiddleName',
  'internationalLastName',
  'nickname',
  'workEmail',
  'employmentType',
  'status',
  'hireDate',
  'probationEndDate',
  'userId',
]);

const PERSONAL_ERROR_KEYS = new Set([
  'personalEmail',
  'workPhone',
  'mobilePhone',
  'avatarUrl',
  'dateOfBirth',
  'gender',
  'nationality',
  'nationalId',
  'passportNumber',
  'address',
]);

const EMERGENCY_ERROR_KEYS = new Set([
  'emergencyContactName',
  'emergencyContactRelationship',
  'emergencyContactPhone',
]);

const CREATE_REQUIRED = [
  'legalEntityRefId',
  'employeeCode',
  'title',
  'firstName',
  'lastName',
  'internationalTitle',
  'internationalFirstName',
  'internationalLastName',
  'workEmail',
  'employmentType',
  'status',
] as const;

const UPDATE_REQUIRED = [
  'employeeCode',
  'title',
  'firstName',
  'lastName',
  'internationalTitle',
  'internationalFirstName',
  'internationalLastName',
  'workEmail',
  'employmentType',
] as const;

type FormTab = 'general' | 'personal' | 'emergency';

export function EmployeeFormDialog({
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
  initialSeed?: EmployeeFormState | null;
  onDraftBadgeChange?: (hasDraft: boolean) => void;
}) {
  const [tab, setTab] = useState<FormTab>('general');
  const [form, setForm] = useState<EmployeeFormState>(INITIAL_EMPLOYEE_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutationHandlers = useHrmMutationHandlers('/api/v1/employee-directory/employees');

  const isEditing = Boolean(editingRefId);

  useEffect(() => {
    if (!open) return;
    setTab('general');
    setErrors({});
    setForm(initialSeed ?? INITIAL_EMPLOYEE_FORM);
  }, [open, editingRefId, initialSeed]);

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getEmployeeQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && open),
  });

  const serverEditValues = useMemo<EmployeeFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return employeeDetailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useEntityAutoDraft<EmployeeFormState>({
    draftKey: 'hrm-employee',
    open,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_EMPLOYEE_FORM,
    serverEditValues,
    toastDescription: 'Unsaved employee form draft restored from IndexedDB.',
  });

  useEffect(() => {
    onDraftBadgeChange?.(draft.hasCreateDraft);
  }, [draft.hasCreateDraft, onDraftBadgeChange]);

  const finishSave = () => {
    draft.clearAfterSubmit();
    onOpenChange(false);
  };

  const createMutation = useMutation({
    ...createEmployeeProfileMutationOptions(),
    ...mutationHandlers(
      { success: 'Employee created', failure: 'Failed to create employee' },
      finishSave,
    ),
  });

  const updateMutation = useMutation({
    ...updateEmployeeMutationOptions(),
    ...mutationHandlers(
      { success: 'Employee updated', failure: 'Failed to update employee' },
      finishSave,
    ),
  });

  const setField = <K extends keyof EmployeeFormState>(key: K, value: EmployeeFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const focusFirstErrorTab = (nextErrors: Record<string, string>) => {
    const keys = Object.keys(nextErrors);
    if (keys.some((k) => GENERAL_ERROR_KEYS.has(k))) {
      setTab('general');
      return;
    }
    if (keys.some((k) => PERSONAL_ERROR_KEYS.has(k) || k.startsWith('address.'))) {
      setTab('personal');
      return;
    }
    if (keys.some((k) => EMERGENCY_ERROR_KEYS.has(k))) {
      setTab('emergency');
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const hireDateIso = parseDateToUtcIso(form.hireDate, false);
    const probationIso = form.probationEndDate.trim()
      ? parseDateToUtcIso(form.probationEndDate, true)
      : null;

    const dateErrors: Record<string, string> = {};
    if (!hireDateIso) dateErrors.hireDate = 'Enter a valid hire date';
    if (form.probationEndDate.trim() && !probationIso) {
      dateErrors.probationEndDate = 'Enter a valid probation end date';
    }
    if (form.dateOfBirth.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth.trim())) {
      dateErrors.dateOfBirth = 'Enter a valid birth date';
    }
    if (Object.keys(dateErrors).length > 0) {
      setErrors(dateErrors);
      focusFirstErrorTab(dateErrors);
      return;
    }

    const addressFields = {
      rawAddress: emptyToNull(form.rawAddress),
      houseNo: emptyToNull(form.houseNo),
      building: emptyToNull(form.building),
      moo: emptyToNull(form.moo),
      soi: emptyToNull(form.soi),
      road: emptyToNull(form.road),
      subDistrict: emptyToNull(form.subDistrict),
      district: emptyToNull(form.district),
      province: emptyToNull(form.province),
      postalCode: emptyToNull(form.postalCode),
      country: emptyToNull(form.country),
    };
    const hasAddress = Object.values(addressFields).some((v) => v !== null);

    const common = {
      employeeCode: form.employeeCode.trim(),
      title: form.title.trim(),
      firstName: form.firstName.trim(),
      middleName: emptyToNull(form.middleName),
      lastName: form.lastName.trim(),
      internationalTitle: form.internationalTitle.trim(),
      internationalFirstName: form.internationalFirstName.trim(),
      internationalMiddleName: emptyToNull(form.internationalMiddleName),
      internationalLastName: form.internationalLastName.trim(),
      nickname: emptyToNull(form.nickname),
      workEmail: form.workEmail.trim(),
      personalEmail: emptyToNull(form.personalEmail),
      workPhone: emptyToNull(form.workPhone),
      mobilePhone: emptyToNull(form.mobilePhone),
      avatarUrl: emptyToNull(form.avatarUrl),
      address: hasAddress ? addressFields : null,
      dateOfBirth: emptyToNull(form.dateOfBirth),
      gender: emptyToNull(form.gender),
      nationality: emptyToNull(form.nationality),
      nationalId: emptyToNull(form.nationalId),
      passportNumber: emptyToNull(form.passportNumber),
      emergencyContactName: emptyToNull(form.emergencyContactName),
      emergencyContactRelationship: emptyToNull(form.emergencyContactRelationship),
      emergencyContactPhone: emptyToNull(form.emergencyContactPhone),
      employmentType: form.employmentType,
      hireDate: hireDateIso ?? '',
      probationEndDate: probationIso,
    };

    if (editingRefId) {
      const res = validateWithZod(updateEmployeeBodySchema, common, UPDATE_REQUIRED);
      if (!res.success) {
        setErrors(res.errors);
        focusFirstErrorTab(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        createEmployeeProfileBodySchema,
        {
          ...common,
          legalEntityRefId: form.legalEntityRefId,
          status: form.status,
          userId: emptyToNull(form.userId),
          isActive: form.isActive,
        },
        CREATE_REQUIRED,
      );
      if (!res.success) {
        setErrors(res.errors);
        focusFirstErrorTab(res.errors);
        return;
      }
      createMutation.mutate({ body: res.data });
    }
  };

  const errorKeys = Object.keys(errors);
  const hasGeneralErrors = errorKeys.some((k) => GENERAL_ERROR_KEYS.has(k));
  const hasPersonalErrors = errorKeys.some(
    (k) => PERSONAL_ERROR_KEYS.has(k) || k.startsWith('address.'),
  );
  const hasEmergencyErrors = errorKeys.some((k) => EMERGENCY_ERROR_KEYS.has(k));

  return (
    <HrmFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Employee' : 'Create Employee'}
      description="Manage directory profile, multilingual names, contact info, and optional identity account binding."
      onSubmit={handleSubmit}
      draft={draft}
      isEditing={isEditing}
      isSaving={createMutation.isPending || updateMutation.isPending}
      isLoadingDetail={editDetailQuery.isLoading}
      maxWidthClassName="max-w-3xl"
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as FormTab)}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="general" className="gap-1.5">
            <span>General</span>
            {hasGeneralErrors ? <span className="size-1.5 rounded-full bg-destructive" /> : null}
          </TabsTrigger>
          <TabsTrigger value="personal" className="gap-1.5">
            <span>Personal & Address</span>
            {hasPersonalErrors ? <span className="size-1.5 rounded-full bg-destructive" /> : null}
          </TabsTrigger>
          <TabsTrigger value="emergency" className="gap-1.5">
            <span>Emergency Contact</span>
            {hasEmergencyErrors ? <span className="size-1.5 rounded-full bg-destructive" /> : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <HrmFormField label="Legal Entity" required error={errors.legalEntityRefId}>
              <LegalEntitySelect
                value={form.legalEntityRefId}
                disabled={isEditing}
                onValueChange={(val) => setField('legalEntityRefId', val)}
              />
            </HrmFormField>
            <HrmFormField label="Employee Code" required error={errors.employeeCode}>
              <Input
                value={form.employeeCode}
                onChange={(e) => setField('employeeCode', e.target.value)}
                placeholder="EMP-001"
                className="font-mono"
              />
            </HrmFormField>
          </div>

          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Local Name
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <HrmFormField label="Title" required error={errors.title}>
                <Input
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="Mr. / น.ส."
                />
              </HrmFormField>
              <HrmFormField label="First Name" required error={errors.firstName}>
                <Input
                  value={form.firstName}
                  onChange={(e) => setField('firstName', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Middle Name" error={errors.middleName}>
                <Input
                  value={form.middleName}
                  onChange={(e) => setField('middleName', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Last Name" required error={errors.lastName}>
                <Input
                  value={form.lastName}
                  onChange={(e) => setField('lastName', e.target.value)}
                />
              </HrmFormField>
            </div>
          </div>

          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              International Name
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <HrmFormField label="Intl Title" required error={errors.internationalTitle}>
                <Input
                  value={form.internationalTitle}
                  onChange={(e) => setField('internationalTitle', e.target.value)}
                  placeholder="Mr. / Ms."
                />
              </HrmFormField>
              <HrmFormField label="Intl First Name" required error={errors.internationalFirstName}>
                <Input
                  value={form.internationalFirstName}
                  onChange={(e) => setField('internationalFirstName', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Intl Middle Name" error={errors.internationalMiddleName}>
                <Input
                  value={form.internationalMiddleName}
                  onChange={(e) => setField('internationalMiddleName', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Intl Last Name" required error={errors.internationalLastName}>
                <Input
                  value={form.internationalLastName}
                  onChange={(e) => setField('internationalLastName', e.target.value)}
                />
              </HrmFormField>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <HrmFormField label="Work Email" required error={errors.workEmail}>
              <Input
                type="email"
                value={form.workEmail}
                onChange={(e) => setField('workEmail', e.target.value)}
                placeholder="name@company.com"
              />
            </HrmFormField>
            <HrmFormField label="Nickname" error={errors.nickname}>
              <Input
                value={form.nickname}
                onChange={(e) => setField('nickname', e.target.value)}
              />
            </HrmFormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <HrmFormField label="Employment Type" required error={errors.employmentType}>
              <EmploymentTypeSelect
                value={form.employmentType}
                allowEmpty={false}
                onValueChange={(val) => setField('employmentType', val)}
              />
            </HrmFormField>
            {!isEditing ? (
              <HrmFormField label="Initial Status" required error={errors.status}>
                <EmployeeStatusSelect
                  value={form.status}
                  allowEmpty={false}
                  onValueChange={(val) => setField('status', val)}
                />
              </HrmFormField>
            ) : (
              <HrmFormField label="Hire Date" required error={errors.hireDate}>
                <Input
                  type="date"
                  value={form.hireDate}
                  onChange={(e) => setField('hireDate', e.target.value)}
                />
              </HrmFormField>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {!isEditing ? (
              <HrmFormField label="Hire Date" required error={errors.hireDate}>
                <Input
                  type="date"
                  value={form.hireDate}
                  onChange={(e) => setField('hireDate', e.target.value)}
                />
              </HrmFormField>
            ) : null}
            <HrmFormField label="Probation End Date" error={errors.probationEndDate}>
              <Input
                type="date"
                value={form.probationEndDate}
                onChange={(e) => setField('probationEndDate', e.target.value)}
              />
            </HrmFormField>
          </div>

          {!isEditing ? (
            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <HrmFormField
                label="Identity User Account (Optional)"
                error={errors.userId}
                hint="You can also bind or unbind user accounts later from the directory."
              >
                <UserAccountSelect
                  value={form.userId}
                  onValueChange={(val) => setField('userId', val)}
                />
              </HrmFormField>
              <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                <span className="text-xs font-medium text-foreground">Active Employee</span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setField('isActive', checked)}
                />
              </div>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="personal" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <HrmFormField label="Personal Email" error={errors.personalEmail}>
              <Input
                type="email"
                value={form.personalEmail}
                onChange={(e) => setField('personalEmail', e.target.value)}
              />
            </HrmFormField>
            <HrmFormField label="Work Phone" error={errors.workPhone}>
              <Input
                value={form.workPhone}
                onChange={(e) => setField('workPhone', e.target.value)}
              />
            </HrmFormField>
            <HrmFormField label="Mobile Phone" error={errors.mobilePhone}>
              <Input
                value={form.mobilePhone}
                onChange={(e) => setField('mobilePhone', e.target.value)}
              />
            </HrmFormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <HrmFormField label="Date of Birth" error={errors.dateOfBirth}>
              <Input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setField('dateOfBirth', e.target.value)}
              />
            </HrmFormField>
            <HrmFormField label="Gender" error={errors.gender}>
              <GenderSelect
                value={form.gender}
                onValueChange={(val) => setField('gender', val)}
              />
            </HrmFormField>
            <HrmFormField label="Nationality" error={errors.nationality}>
              <Input
                value={form.nationality}
                onChange={(e) => setField('nationality', e.target.value)}
                placeholder="TH"
              />
            </HrmFormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <HrmFormField label="National ID" error={errors.nationalId}>
              <Input
                value={form.nationalId}
                onChange={(e) => setField('nationalId', e.target.value)}
                className="font-mono"
              />
            </HrmFormField>
            <HrmFormField label="Passport Number" error={errors.passportNumber}>
              <Input
                value={form.passportNumber}
                onChange={(e) => setField('passportNumber', e.target.value)}
                className="font-mono"
              />
            </HrmFormField>
            <HrmFormField label="Avatar URL" error={errors.avatarUrl}>
              <Input
                value={form.avatarUrl}
                onChange={(e) => setField('avatarUrl', e.target.value)}
                placeholder="https://..."
              />
            </HrmFormField>
          </div>

          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Address
            </p>
            <HrmFormField label="Full / Raw Address">
              <Input
                value={form.rawAddress}
                onChange={(e) => setField('rawAddress', e.target.value)}
                placeholder="Unstructured or combined address line"
              />
            </HrmFormField>
            <div className="grid gap-3 sm:grid-cols-3">
              <HrmFormField label="House No.">
                <Input
                  value={form.houseNo}
                  onChange={(e) => setField('houseNo', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Building">
                <Input
                  value={form.building}
                  onChange={(e) => setField('building', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Moo">
                <Input value={form.moo} onChange={(e) => setField('moo', e.target.value)} />
              </HrmFormField>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <HrmFormField label="Soi">
                <Input value={form.soi} onChange={(e) => setField('soi', e.target.value)} />
              </HrmFormField>
              <HrmFormField label="Road">
                <Input value={form.road} onChange={(e) => setField('road', e.target.value)} />
              </HrmFormField>
              <HrmFormField label="Sub-District">
                <Input
                  value={form.subDistrict}
                  onChange={(e) => setField('subDistrict', e.target.value)}
                />
              </HrmFormField>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <HrmFormField label="District">
                <Input
                  value={form.district}
                  onChange={(e) => setField('district', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Province">
                <Input
                  value={form.province}
                  onChange={(e) => setField('province', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Postal Code">
                <Input
                  value={form.postalCode}
                  onChange={(e) => setField('postalCode', e.target.value)}
                />
              </HrmFormField>
              <HrmFormField label="Country">
                <Input
                  value={form.country}
                  onChange={(e) => setField('country', e.target.value)}
                />
              </HrmFormField>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="emergency" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <HrmFormField label="Contact Name" error={errors.emergencyContactName}>
              <Input
                value={form.emergencyContactName}
                onChange={(e) => setField('emergencyContactName', e.target.value)}
              />
            </HrmFormField>
            <HrmFormField label="Relationship" error={errors.emergencyContactRelationship}>
              <Input
                value={form.emergencyContactRelationship}
                onChange={(e) => setField('emergencyContactRelationship', e.target.value)}
                placeholder="Spouse, Parent, Sibling…"
              />
            </HrmFormField>
            <HrmFormField label="Contact Phone" error={errors.emergencyContactPhone}>
              <Input
                value={form.emergencyContactPhone}
                onChange={(e) => setField('emergencyContactPhone', e.target.value)}
              />
            </HrmFormField>
          </div>
        </TabsContent>
      </Tabs>
    </HrmFormDialog>
  );
}
