import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Landmark, Pencil, Plus, Trash2 } from 'lucide-react';
import { addTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useAddTaxBranch';
import { createLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useCreateLegalEntity';
import { deleteLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useDeleteLegalEntity';
import { getLegalEntityQueryOptions } from '@/core/api/generated/hooks/legalEntities/useGetLegalEntity';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { updateLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useUpdateLegalEntity';
import { updateLegalEntityProfileMutationOptions } from '@/core/api/generated/hooks/legalEntities/useUpdateLegalEntityProfile';
import type { LegalEntityDetailResponse } from '@/core/api/generated/types/LegalEntityDetailResponse';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import { addTaxBranchBodySchema } from '@/core/api/generated/zod/legalEntities/addTaxBranchSchema';
import { createLegalEntityBodySchema } from '@/core/api/generated/zod/legalEntities/createLegalEntitySchema';
import { updateLegalEntityProfileBodySchema } from '@/core/api/generated/zod/legalEntities/updateLegalEntityProfileSchema';
import { updateLegalEntityBodySchema } from '@/core/api/generated/zod/legalEntities/updateLegalEntitySchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { LegalEntityInspectSheet } from '@/modules/organization/components/inspect';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgFormDialog,
  OrgHeaderMeta,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import {
  clampGridPageSize,
  OrgDataTable,
  type DataGridFilter,
} from '@/modules/organization/components/org-data-table';
import {
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  OrgDraftStatusBar,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgFormDialog } from '@/modules/organization/hooks/use-org-form-dialog';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  orgCrudMessages,
  useOrgMutationHandlers,
} from '@/modules/organization/hooks/use-org-mutation-handlers';
import {
  scopedQueryOptions,
  type OrgTenantScope,
} from '@/modules/organization/hooks/use-org-query';

interface LegalEntityFormState {
  code: string;
  countryCode: string;
  legalName: string;
  intlName: string;
  taxId: string;
  baseCurrency: string;
  regNumber: string;
  fiscalYearStartMonth: string;
  timeZoneId: string;
}

const INITIAL_FORM: LegalEntityFormState = {
  code: '',
  countryCode: 'TH',
  legalName: '',
  intlName: '',
  taxId: '',
  baseCurrency: 'THB',
  regNumber: '',
  fiscalYearStartMonth: '1',
  timeZoneId: 'Asia/Bangkok',
};

interface ProfileFormState {
  tradeName: string;
  email: string;
  phone: string;
  website: string;
  logoUrl: string;
}

interface BranchFormState {
  branchCode: string;
  name: string;
  intlName: string;
  taxSubId: string;
  rawAddress: string;
}

const EMPTY_BRANCH_FORM: BranchFormState = {
  branchCode: '',
  name: '',
  intlName: '',
  taxSubId: '',
  rawAddress: '',
};

const EMPTY_PROFILE_FORM: ProfileFormState = {
  tradeName: '',
  email: '',
  phone: '',
  website: '',
  logoUrl: '',
};

const EMPTY_LEGAL_ENTITIES: LegalEntitySummaryResponse[] = [];
const CASL_SUBJECT = 'LegalEntity';
const API_PREFIX = '/api/v1/organizations/legal-entities';
const UPDATE_REQUIRED = ['code', 'legalName', 'intlName', 'taxId', 'baseCurrency'] as const;
const CREATE_REQUIRED = ['code', 'countryCode', 'legalName', 'intlName', 'taxId', 'baseCurrency'] as const;

const messages = {
  ...orgCrudMessages('Legal entity'),
  profile: { success: 'Company profile updated', failure: 'Failed to update profile' },
  addBranch: { success: 'Tax branch added', failure: 'Failed to add branch' },
};

function summaryToFormState(item: LegalEntitySummaryResponse): LegalEntityFormState {
  return {
    code: item.code,
    countryCode: item.countryCode,
    legalName: item.legalName,
    intlName: item.intlName,
    taxId: item.taxId,
    baseCurrency: item.baseCurrency,
    regNumber: '',
    fiscalYearStartMonth: '1',
    timeZoneId: 'Asia/Bangkok',
  };
}

function detailToFormState(detail: LegalEntityDetailResponse): LegalEntityFormState {
  return {
    code: detail.code,
    countryCode: detail.countryCode,
    legalName: detail.legalName,
    intlName: detail.intlName,
    taxId: detail.taxId,
    baseCurrency: detail.baseCurrency,
    regNumber: detail.regNumber ?? '',
    fiscalYearStartMonth:
      detail.fiscalYearStartMonth != null ? String(detail.fiscalYearStartMonth) : '',
    timeZoneId: detail.timeZoneId ?? '',
  };
}

export default function LegalEntitiesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    toGridPagination,
    pageNumber,
    pageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const countryFilter = search.country ?? '';
  const inspectRefId = search.inspectId ?? '';

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
  });
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;

  const [deleteTarget, setDeleteTarget] = useState<LegalEntitySummaryResponse | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchLegalEntitiesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          CountryCode: countryFilter.trim() || undefined,
        },
      }),
    ),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getLegalEntityQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const serverEditValues = useMemo<LegalEntityFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<LegalEntityFormState>({
    draftKey: 'legal-entity',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved legal entity draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createLegalEntityMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateLegalEntityMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteLegalEntityMutationOptions(),
    ...mutationHandlers(messages.remove),
    onSuccess: (_data, variables) => {
      const base = mutationHandlers(messages.remove, () => {
        setDeleteTarget(null);
        if (inspectRefId && inspectRefId === variables.path.refId) {
          updateSearch({ inspectId: undefined }, true);
        }
      });
      base.onSuccess();
    },
  });

  const linkToCreateCostCenter = (legalEntityRefId: string) => {
    navigate({
      to: '/$moduleId/$menuId',
      params: { moduleId: 'organization', menuId: 'cost-centers' },
      search: { section: 'common', legalEntityRefId, action: 'create' },
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const fyMonth = form.fiscalYearStartMonth ? Number(form.fiscalYearStartMonth) : null;
    const common = {
      code: form.code.trim(),
      legalName: form.legalName.trim(),
      intlName: form.intlName.trim(),
      taxId: form.taxId.trim(),
      baseCurrency: form.baseCurrency.trim().toUpperCase(),
      regNumber: emptyToNull(form.regNumber),
      fiscalYearStartMonth: fyMonth,
      timeZoneId: emptyToNull(form.timeZoneId),
    };

    if (editingRefId) {
      const result = validateWithZod(updateLegalEntityBodySchema, common, UPDATE_REQUIRED);
      if (!result.success) return dialog.setErrors(result.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const result = validateWithZod(
        createLegalEntityBodySchema,
        { ...common, countryCode: form.countryCode.trim().toUpperCase() },
        CREATE_REQUIRED,
      );
      if (!result.success) return dialog.setErrors(result.errors);
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_LEGAL_ENTITIES;

  const columns = useMemo<ColumnDef<LegalEntitySummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      {
        accessorKey: 'legalName',
        header: 'Legal Entity',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.legalName}</div>
            <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
          </div>
        ),
      },
      {
        accessorKey: 'taxId',
        header: 'Tax ID',
        cell: ({ row }) => <span className="font-mono text-xs tabular">{row.original.taxId}</span>,
      },
      {
        accessorKey: 'countryCode',
        header: 'Country / CCY',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Badge variant="outline">{row.original.countryCode}</Badge>
            <Badge variant="secondary">{row.original.baseCurrency}</Badge>
          </div>
        ),
      },
      {
        accessorKey: 'activeBranchCount',
        header: 'Active Branches',
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">
            {String(row.original.activeBranchCount)}
          </span>
        ),
      },
      orgActionsColumn((item) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Can I="create" a="CostCenter">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => linkToCreateCostCenter(item.refId)}
              title="Create Cost Center for this Legal Entity"
            >
              <Landmark className="size-3.5" />
              <span className="hidden xl:inline">+ Cost Center</span>
            </Button>
          </Can>
          <Can I="update" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => openEdit(item.refId, summaryToFormState(item))}
              title="Edit"
            >
              <Pencil className="size-3.5" />
            </Button>
          </Can>
          <Can I="delete" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleteTarget(item)}
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </Can>
        </div>
      )),
    ],
    [openEdit],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        type: 'text',
        id: 'country',
        label: 'Country Code',
        placeholder: 'Country (TH)',
        value: countryFilter,
        onChange: (val) => applyFilterPatch({ country: val.trim().toUpperCase() || undefined }),
        className: 'sm:w-28',
      },
    ],
    [countryFilter, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage tenant legal entities, corporate profiles, and tax branches."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} entities`}
            sectionTitle={sectionTitle}
            hasCreateDraft={draft.hasCreateDraft}
          />
        }
        actions={
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a={CASL_SUBJECT}>
              <Button size="sm" onClick={dialog.openCreate}>
                <Plus className="size-3.5" />
                New Legal Entity
              </Button>
            </Can>
          </>
        }
      />

      <Panel
        title="Legal Entities"
        description="Click a row to inspect profile and manage tax branches."
      >
        <OrgDataTable
          data={items}
          columns={columns}
          search={{
            value: keyword,
            onChange: setKeyword,
            placeholder: 'Search code, name, tax ID…',
          }}
          filters={tableFilters}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="Building2"
          emptyTitle="No legal entities"
          emptyDescription="Create your first legal entity to anchor cost centers, OUs, and positions."
          onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <LegalEntityInspectSheet
        scope={scope}
        inspectRefId={inspectRefId}
        onClose={() => updateSearch({ inspectId: undefined }, true)}
        onCopyDeepLink={copyDeepLink}
        onCreateCostCenter={linkToCreateCostCenter}
        onOpenProfile={() => setProfileDialogOpen(true)}
        onOpenAddBranch={() => setBranchDialogOpen(true)}
      />

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Legal Entity' : 'Create Legal Entity'}
        description="Registered corporate entity used across cost centers, OUs, and positions."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Code"
            required
            error={dialog.errors.code}
            value={form.code}
            onChange={(value) => setField('code', value)}
            placeholder="TH-HQ"
          />
          <OrgTextField
            label="Tax ID"
            required
            error={dialog.errors.taxId}
            value={form.taxId}
            onChange={(value) => setField('taxId', value)}
            placeholder="0105560000000"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Legal Name"
            required
            error={dialog.errors.legalName}
            value={form.legalName}
            onChange={(value) => setField('legalName', value)}
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {!isEditing ? (
            <OrgTextField
              label="Country Code"
              required
              error={dialog.errors.countryCode}
              value={form.countryCode}
              onChange={(value) => setField('countryCode', value)}
              placeholder="TH"
            />
          ) : null}
          <OrgTextField
            label="Base Currency"
            required
            error={dialog.errors.baseCurrency}
            value={form.baseCurrency}
            onChange={(value) => setField('baseCurrency', value)}
            placeholder="THB"
          />
          <OrgTextField
            label="FY Start Month"
            type="number"
            min={1}
            error={dialog.errors.fiscalYearStartMonth}
            value={form.fiscalYearStartMonth}
            onChange={(value) => setField('fiscalYearStartMonth', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Registration Number"
            error={dialog.errors.regNumber}
            value={form.regNumber}
            onChange={(value) => setField('regNumber', value)}
          />
          <OrgTextField
            label="Time Zone"
            error={dialog.errors.timeZoneId}
            value={form.timeZoneId}
            onChange={(value) => setField('timeZoneId', value)}
          />
        </div>
      </OrgFormDialog>

      <CompanyProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        scope={scope}
        inspectRefId={inspectRefId}
        mutationHandlers={mutationHandlers}
      />

      <AddTaxBranchDialog
        open={branchDialogOpen}
        onOpenChange={setBranchDialogOpen}
        inspectRefId={inspectRefId}
        mutationHandlers={mutationHandlers}
      />

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Legal Entity"
        description={`Delete "${deleteTarget?.legalName ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Sub-dialogs                                                                 */
/* -------------------------------------------------------------------------- */

type MutationHandlersFn = ReturnType<typeof useOrgMutationHandlers>;

function CompanyProfileDialog({
  open,
  onOpenChange,
  scope,
  inspectRefId,
  mutationHandlers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: OrgTenantScope;
  inspectRefId: string;
  mutationHandlers: MutationHandlersFn;
}) {
  const [form, setForm] = useState<ProfileFormState>(EMPTY_PROFILE_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getLegalEntityQueryOptions({ path: { refId: inspectRefId } })),
    enabled: Boolean(open && inspectRefId),
  });
  const detail = detailQuery.data;

  const serverValues = useMemo<ProfileFormState | null>(() => {
    if (!inspectRefId || !detail || detail.refId !== inspectRefId) return null;
    return {
      tradeName: detail.profile.tradeName ?? '',
      email: detail.profile.email ?? '',
      phone: detail.profile.phone ?? '',
      website: detail.profile.website ?? '',
      logoUrl: detail.profile.logoUrl ?? '',
    };
  }, [inspectRefId, detail]);

  const draft = useOrgAutoDraft<ProfileFormState>({
    draftKey: 'legal-entity-profile',
    open,
    editingRefId: inspectRefId || null,
    values: form,
    setValues: setForm,
    initialCreateValues: EMPTY_PROFILE_FORM,
    serverEditValues: serverValues,
    toastDescription: 'Unsaved company profile draft restored from IndexedDB.',
  });

  const profileMutation = useMutation({
    ...updateLegalEntityProfileMutationOptions(),
    ...mutationHandlers(messages.profile, () => {
      draft.clearAfterSubmit();
      onOpenChange(false);
    }),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setErrors({});
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Company Profile</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!inspectRefId) return;
            const payload = {
              tradeName: emptyToNull(form.tradeName),
              email: emptyToNull(form.email),
              phone: emptyToNull(form.phone),
              website: emptyToNull(form.website),
              logoUrl: emptyToNull(form.logoUrl),
            };
            const res = validateWithZod(updateLegalEntityProfileBodySchema, payload);
            if (!res.success) return setErrors(res.errors);
            setErrors({});
            profileMutation.mutate({ path: { refId: inspectRefId }, body: res.data });
          }}
          className="space-y-3"
        >
          <OrgTextField
            label="Trade Name"
            error={errors.tradeName}
            value={form.tradeName}
            onChange={(value) => setForm((f) => ({ ...f, tradeName: value }))}
          />
          <FormField label="Email" error={errors.email}>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </FormField>
          <OrgTextField
            label="Phone"
            error={errors.phone}
            value={form.phone}
            onChange={(value) => setForm((f) => ({ ...f, phone: value }))}
          />
          <OrgTextField
            label="Website"
            error={errors.website}
            value={form.website}
            onChange={(value) => setForm((f) => ({ ...f, website: value }))}
          />
          <OrgDraftStatusBar draft={draft} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={profileMutation.isPending}>
              Save Profile
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddTaxBranchDialog({
  open,
  onOpenChange,
  inspectRefId,
  mutationHandlers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inspectRefId: string;
  mutationHandlers: MutationHandlersFn;
}) {
  const [form, setForm] = useState<BranchFormState>(EMPTY_BRANCH_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const draft = useOrgAutoDraft<BranchFormState>({
    draftKey: `legal-entity-branch:${inspectRefId || 'none'}`,
    open,
    editingRefId: null,
    values: form,
    setValues: setForm,
    initialCreateValues: EMPTY_BRANCH_FORM,
    serverEditValues: null,
    toastDescription: 'Unsaved tax branch draft restored from IndexedDB.',
  });

  const addBranchMutation = useMutation({
    ...addTaxBranchMutationOptions(),
    ...mutationHandlers(messages.addBranch, () => {
      draft.clearAfterSubmit();
      onOpenChange(false);
    }),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setErrors({});
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Tax Branch</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!inspectRefId) return;
            const payload = {
              branchCode: form.branchCode.trim(),
              name: form.name.trim(),
              intlName: form.intlName.trim(),
              taxSubId: emptyToNull(form.taxSubId),
              address: { rawAddress: emptyToNull(form.rawAddress) },
              isActive: true,
            };
            const res = validateWithZod(addTaxBranchBodySchema, payload, [
              'branchCode',
              'name',
              'intlName',
            ]);
            if (!res.success) return setErrors(res.errors);
            addBranchMutation.mutate({
              path: { legalEntityRefId: inspectRefId },
              body: res.data,
            });
          }}
          className="space-y-3"
        >
          <OrgTextField
            label="Branch Code"
            required
            error={errors.branchCode}
            value={form.branchCode}
            onChange={(value) => setForm((f) => ({ ...f, branchCode: value }))}
            placeholder="00001"
          />
          <OrgTextField
            label="Branch Name"
            required
            error={errors.name}
            value={form.name}
            onChange={(value) => setForm((f) => ({ ...f, name: value }))}
          />
          <OrgTextField
            label="International Name"
            required
            error={errors.intlName}
            value={form.intlName}
            onChange={(value) => setForm((f) => ({ ...f, intlName: value }))}
          />
          <OrgTextField
            label="Address"
            value={form.rawAddress}
            onChange={(value) => setForm((f) => ({ ...f, rawAddress: value }))}
          />
          <OrgDraftStatusBar draft={draft} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={addBranchMutation.isPending}>
              Add Branch
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
