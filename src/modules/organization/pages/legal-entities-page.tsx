import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Building2, Landmark, Pencil, Plus, Power, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { activateTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useActivateTaxBranch';
import { addTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useAddTaxBranch';
import { closeTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useCloseTaxBranch';
import { createLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useCreateLegalEntity';
import { deleteLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useDeleteLegalEntity';
import { getLegalEntityQueryOptions } from '@/core/api/generated/hooks/legalEntities/useGetLegalEntity';
import { removeTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useRemoveTaxBranch';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { updateLegalEntityMutationOptions } from '@/core/api/generated/hooks/legalEntities/useUpdateLegalEntity';
import { updateLegalEntityProfileMutationOptions } from '@/core/api/generated/hooks/legalEntities/useUpdateLegalEntityProfile';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { InfoRow, PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  OrgDraftStatusBar,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  scopedQueryOptions,
  useOrgInvalidate,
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

export default function LegalEntitiesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const invalidate = useOrgInvalidate();
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });

  const countryFilter = search.country ?? '';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<LegalEntityFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<LegalEntitySummaryResponse | null>(null);

  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileForm, setProfileForm] = useState<ProfileFormState>(EMPTY_PROFILE_FORM);

  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [branchForm, setBranchForm] = useState<BranchFormState>(EMPTY_BRANCH_FORM);
  const [branchErrors, setBranchErrors] = useState<Record<string, string>>({});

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

  const inspectRefId = search.inspectId ?? '';
  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getLegalEntityQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getLegalEntityQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<LegalEntityFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      code: d.code,
      countryCode: d.countryCode,
      legalName: d.legalName,
      intlName: d.intlName,
      taxId: d.taxId,
      baseCurrency: d.baseCurrency,
      regNumber: d.regNumber ?? '',
      fiscalYearStartMonth: d.fiscalYearStartMonth != null ? String(d.fiscalYearStartMonth) : '',
      timeZoneId: d.timeZoneId ?? '',
    };
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<LegalEntityFormState>({
    draftKey: 'legal-entity',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved legal entity draft restored from IndexedDB.',
  });

  const serverProfileValues = useMemo<ProfileFormState | null>(() => {
    const d = detailQuery.data;
    if (!inspectRefId || !d || d.refId !== inspectRefId) return null;
    return {
      tradeName: d.profile.tradeName ?? '',
      email: d.profile.email ?? '',
      phone: d.profile.phone ?? '',
      website: d.profile.website ?? '',
      logoUrl: d.profile.logoUrl ?? '',
    };
  }, [inspectRefId, detailQuery.data]);

  const profileDraft = useOrgAutoDraft<ProfileFormState>({
    draftKey: 'legal-entity-profile',
    open: profileDialogOpen,
    editingRefId: inspectRefId || null,
    values: profileForm,
    setValues: setProfileForm,
    initialCreateValues: EMPTY_PROFILE_FORM,
    serverEditValues: serverProfileValues,
    toastDescription: 'Unsaved company profile draft restored from IndexedDB.',
  });

  const branchDraft = useOrgAutoDraft<BranchFormState>({
    draftKey: `legal-entity-branch:${inspectRefId || 'none'}`,
    open: branchDialogOpen,
    editingRefId: null,
    values: branchForm,
    setValues: setBranchForm,
    initialCreateValues: EMPTY_BRANCH_FORM,
    serverEditValues: null,
    toastDescription: 'Unsaved tax branch draft restored from IndexedDB.',
  });

  useEffect(() => {
    if (search.action !== 'create') return;
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, editingRefId, updateSearch]);

  const createMutation = useMutation({
    ...createLegalEntityMutationOptions(),
    onSuccess: () => {
      toast.success('Legal entity created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateLegalEntityMutationOptions(),
    onSuccess: () => {
      toast.success('Legal entity updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deleteLegalEntityMutationOptions(),
    onSuccess: (_data, variables) => {
      toast.success('Legal entity deleted');
      setDeleteTarget(null);
      if (inspectRefId && inspectRefId === variables.path.refId) {
        updateSearch({ inspectId: undefined }, true);
      }
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const profileMutation = useMutation({
    ...updateLegalEntityProfileMutationOptions(),
    onSuccess: () => {
      toast.success('Company profile updated');
      profileDraft.clearAfterSubmit();
      setProfileDialogOpen(false);
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update profile'),
  });

  const addBranchMutation = useMutation({
    ...addTaxBranchMutationOptions(),
    onSuccess: () => {
      toast.success('Tax branch added');
      branchDraft.clearAfterSubmit();
      setBranchDialogOpen(false);
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to add branch'),
  });

  const activateBranchMutation = useMutation({
    ...activateTaxBranchMutationOptions(),
    onSuccess: () => {
      toast.success('Branch activated');
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to activate branch'),
  });

  const closeBranchMutation = useMutation({
    ...closeTaxBranchMutationOptions(),
    onSuccess: () => {
      toast.success('Branch closed');
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to close branch'),
  });

  const removeBranchMutation = useMutation({
    ...removeTaxBranchMutationOptions(),
    onSuccess: () => {
      toast.success('Branch removed');
      void invalidate('/api/v1/organizations/legal-entities');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to remove branch'),
  });

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: LegalEntitySummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      code: item.code,
      countryCode: item.countryCode,
      legalName: item.legalName,
      intlName: item.intlName,
      taxId: item.taxId,
      baseCurrency: item.baseCurrency,
      regNumber: '',
      fiscalYearStartMonth: '1',
      timeZoneId: 'Asia/Bangkok',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const linkToCreateCostCenter = (legalEntityRefId: string) => {
    navigate({
      to: '/$moduleId/$menuId',
      params: { moduleId: 'organization', menuId: 'cost-centers' },
      search: { section: 'common', legalEntityRefId, action: 'create' },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fyMonth = form.fiscalYearStartMonth ? Number(form.fiscalYearStartMonth) : null;

    if (editingRefId) {
      const payload = {
        code: form.code.trim(),
        legalName: form.legalName.trim(),
        intlName: form.intlName.trim(),
        taxId: form.taxId.trim(),
        baseCurrency: form.baseCurrency.trim().toUpperCase(),
        regNumber: emptyToNull(form.regNumber),
        fiscalYearStartMonth: fyMonth,
        timeZoneId: emptyToNull(form.timeZoneId),
      };
      const result = validateWithZod(updateLegalEntityBodySchema, payload, [
        'code',
        'legalName',
        'intlName',
        'taxId',
        'baseCurrency',
      ]);
      if (!result.success) {
        setErrors(result.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const payload = {
        code: form.code.trim(),
        countryCode: form.countryCode.trim().toUpperCase(),
        legalName: form.legalName.trim(),
        intlName: form.intlName.trim(),
        taxId: form.taxId.trim(),
        baseCurrency: form.baseCurrency.trim().toUpperCase(),
        regNumber: emptyToNull(form.regNumber),
        fiscalYearStartMonth: fyMonth,
        timeZoneId: emptyToNull(form.timeZoneId),
      };
      const result = validateWithZod(createLegalEntityBodySchema, payload, [
        'code',
        'countryCode',
        'legalName',
        'intlName',
        'taxId',
        'baseCurrency',
      ]);
      if (!result.success) {
        setErrors(result.errors);
        return;
      }
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_LEGAL_ENTITIES;

  const columns = useMemo<ColumnDef<LegalEntitySummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
        ),
      },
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
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Can I="create" a="CostCenter">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => linkToCreateCostCenter(row.original.refId)}
                title="Create Cost Center for this Legal Entity"
              >
                <Landmark className="size-3.5" />
                <span className="hidden xl:inline">+ Cost Center</span>
              </Button>
            </Can>
            <Can I="update" a="LegalEntity">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="LegalEntity">
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteTarget(row.original)}
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [],
  );

  const detail = detailQuery.data;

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
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} entities
            </Badge>
            <Badge variant="secondary" className="normal-case tracking-normal">
              {sectionTitle}
            </Badge>
            {draft.hasCreateDraft ? (
              <Badge variant="info" className="normal-case tracking-normal">
                Saved draft
              </Badge>
            ) : null}
          </>
        }
        actions={
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a="LegalEntity">
              <Button size="sm" onClick={openCreate}>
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
          pagination={{
            pageNumber: Number(listQuery.data?.pageNumber ?? pageNumber),
            pageSize: clampGridPageSize(Number(listQuery.data?.pageSize ?? pageSize)),
            totalCount: Number(listQuery.data?.totalCount ?? 0),
            totalPages: Number(listQuery.data?.totalPages ?? 1),
            onPageChange: setPageNumber,
            onPageSizeChange: (nextSize) => {
              setPageSize(nextSize);
              setPageNumber(1);
            },
          }}
          getRowId={(row) => row.refId}
        />
      </Panel>

      {/* Inspect Legal Entity Sheet */}
      <Sheet
        open={Boolean(inspectRefId)}
        onOpenChange={(open) => !open && updateSearch({ inspectId: undefined }, true)}
      >
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          <SheetHeader className="border-b border-border/70 px-6 py-4">
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              {detail?.legalName ?? 'Legal Entity'}
            </SheetTitle>
            <SheetDescription>
              {detail ? `${detail.code} · ${detail.intlName}` : 'Loading details…'}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            {detail ? (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  <Can I="create" a="CostCenter">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => linkToCreateCostCenter(detail.refId)}
                    >
                      <Landmark className="size-3.5" />
                      Create Cost Center
                    </Button>
                  </Can>
                  <Can I="update" a="LegalEntity">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setProfileErrors({});
                        setProfileDialogOpen(true);
                      }}
                    >
                      Edit Profile
                    </Button>
                  </Can>
                </div>

                <div className="space-y-2 rounded-lg border border-border/70 p-3">
                  <InfoRow label="Tax ID" value={detail.taxId} />
                  <InfoRow label="Reg. Number" value={detail.regNumber ?? '—'} />
                  <InfoRow label="Country / Currency" value={`${detail.countryCode} · ${detail.baseCurrency}`} />
                  <InfoRow label="Time Zone" value={detail.timeZoneId ?? '—'} />
                  <InfoRow label="Trade Name" value={detail.profile.tradeName ?? '—'} />
                  <InfoRow label="Email" value={detail.profile.email ?? '—'} />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Tax Branches ({detail.branches.length})
                    </h3>
                    <Can I="update" a="LegalEntity">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setBranchErrors({});
                          setBranchDialogOpen(true);
                        }}
                      >
                        <Plus className="size-3" />
                        Add Branch
                      </Button>
                    </Can>
                  </div>

                  {detail.branches.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No tax branches registered.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.branches.map((b) => (
                        <div
                          key={b.refId}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border/70 p-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold">{b.branchCode}</span>
                              {b.isHeadOffice ? <Badge variant="secondary">HQ</Badge> : null}
                              <StatusPill status={b.isActive ? 'Active' : 'Closed'} />
                            </div>
                            <p className="truncate text-xs font-medium text-foreground">{b.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {b.address?.rawAddress || b.intlName}
                            </p>
                          </div>
                          <Can I="update" a="LegalEntity">
                            <div className="flex shrink-0 items-center gap-1">
                              {b.isActive ? (
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Close branch"
                                  onClick={() =>
                                    closeBranchMutation.mutate({
                                      path: { legalEntityRefId: detail.refId, refId: b.refId },
                                    })
                                  }
                                >
                                  <XCircle className="size-3.5" />
                                </Button>
                              ) : (
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Activate branch"
                                  onClick={() =>
                                    activateBranchMutation.mutate({
                                      path: { legalEntityRefId: detail.refId, refId: b.refId },
                                    })
                                  }
                                >
                                  <Power className="size-3.5" />
                                </Button>
                              )}
                              {!b.isHeadOffice ? (
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  title="Remove branch"
                                  onClick={() =>
                                    removeBranchMutation.mutate({
                                      path: { legalEntityRefId: detail.refId, refId: b.refId },
                                    })
                                  }
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              ) : null}
                            </div>
                          </Can>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </ScrollArea>
          {detail ? (
            <SheetFooter className="border-t border-border/70 px-6 py-3">
              <div className="flex w-full items-center gap-2">
                <OrgCopyLinkButton variant="ghost" label="Link" onClick={copyDeepLink} />
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto"
                  onClick={() => updateSearch({ inspectId: undefined }, true)}
                >
                  Close
                </Button>
              </div>
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Create / Edit Legal Entity Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRefId ? 'Edit Legal Entity' : 'Create Legal Entity'}</DialogTitle>
            <DialogDescription>
              Registered corporate entity used across cost centers, OUs, and positions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Code" required error={errors.code}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="TH-HQ"
                />
              </FormField>
              <FormField label="Tax ID" required error={errors.taxId}>
                <Input
                  value={form.taxId}
                  onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))}
                  placeholder="0105560000000"
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Legal Name" required error={errors.legalName}>
                <Input
                  value={form.legalName}
                  onChange={(e) => setForm((f) => ({ ...f, legalName: e.target.value }))}
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {!editingRefId ? (
                <FormField label="Country Code" required error={errors.countryCode}>
                  <Input
                    value={form.countryCode}
                    onChange={(e) => setForm((f) => ({ ...f, countryCode: e.target.value }))}
                    placeholder="TH"
                  />
                </FormField>
              ) : null}
              <FormField label="Base Currency" required error={errors.baseCurrency}>
                <Input
                  value={form.baseCurrency}
                  onChange={(e) => setForm((f) => ({ ...f, baseCurrency: e.target.value }))}
                  placeholder="THB"
                />
              </FormField>
              <FormField label="FY Start Month" error={errors.fiscalYearStartMonth}>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={form.fiscalYearStartMonth}
                  onChange={(e) => setForm((f) => ({ ...f, fiscalYearStartMonth: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Registration Number" error={errors.regNumber}>
                <Input
                  value={form.regNumber}
                  onChange={(e) => setForm((f) => ({ ...f, regNumber: e.target.value }))}
                />
              </FormField>
              <FormField label="Time Zone" error={errors.timeZoneId}>
                <Input
                  value={form.timeZoneId}
                  onChange={(e) => setForm((f) => ({ ...f, timeZoneId: e.target.value }))}
                />
              </FormField>
            </div>

            <OrgDraftStatusBar draft={draft} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createMutation.isPending ||
                  updateMutation.isPending ||
                  (Boolean(editingRefId) && editDetailQuery.isLoading)
                }
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving…'
                  : editingRefId
                    ? 'Save Changes'
                    : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Dialog */}
      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Company Profile</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inspectRefId) return;
              const payload = {
                tradeName: emptyToNull(profileForm.tradeName),
                email: emptyToNull(profileForm.email),
                phone: emptyToNull(profileForm.phone),
                website: emptyToNull(profileForm.website),
                logoUrl: emptyToNull(profileForm.logoUrl),
              };
              const res = validateWithZod(updateLegalEntityProfileBodySchema, payload);
              if (!res.success) {
                setProfileErrors(res.errors);
                return;
              }
              setProfileErrors({});
              profileMutation.mutate({ path: { refId: inspectRefId }, body: res.data });
            }}
            className="space-y-3"
          >
            <FormField label="Trade Name" error={profileErrors.tradeName}>
              <Input
                value={profileForm.tradeName}
                onChange={(e) => setProfileForm((f) => ({ ...f, tradeName: e.target.value }))}
              />
            </FormField>
            <FormField label="Email" error={profileErrors.email}>
              <Input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
              />
            </FormField>
            <FormField label="Phone" error={profileErrors.phone}>
              <Input
                value={profileForm.phone}
                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </FormField>
            <FormField label="Website" error={profileErrors.website}>
              <Input
                value={profileForm.website}
                onChange={(e) => setProfileForm((f) => ({ ...f, website: e.target.value }))}
              />
            </FormField>
            <OrgDraftStatusBar draft={profileDraft} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setProfileDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={profileMutation.isPending}>
                Save Profile
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Tax Branch Dialog */}
      <Dialog open={branchDialogOpen} onOpenChange={setBranchDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Tax Branch</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inspectRefId) return;
              const payload = {
                branchCode: branchForm.branchCode.trim(),
                name: branchForm.name.trim(),
                intlName: branchForm.intlName.trim(),
                taxSubId: emptyToNull(branchForm.taxSubId),
                address: { rawAddress: emptyToNull(branchForm.rawAddress) },
                isActive: true,
              };
              const res = validateWithZod(addTaxBranchBodySchema, payload, [
                'branchCode',
                'name',
                'intlName',
              ]);
              if (!res.success) {
                setBranchErrors(res.errors);
                return;
              }
              addBranchMutation.mutate({
                path: { legalEntityRefId: inspectRefId },
                body: res.data,
              });
            }}
            className="space-y-3"
          >
            <FormField label="Branch Code" required error={branchErrors.branchCode}>
              <Input
                value={branchForm.branchCode}
                onChange={(e) => setBranchForm((f) => ({ ...f, branchCode: e.target.value }))}
                placeholder="00001"
              />
            </FormField>
            <FormField label="Branch Name" required error={branchErrors.name}>
              <Input
                value={branchForm.name}
                onChange={(e) => setBranchForm((f) => ({ ...f, name: e.target.value }))}
              />
            </FormField>
            <FormField label="International Name" required error={branchErrors.intlName}>
              <Input
                value={branchForm.intlName}
                onChange={(e) => setBranchForm((f) => ({ ...f, intlName: e.target.value }))}
              />
            </FormField>
            <FormField label="Address">
              <Input
                value={branchForm.rawAddress}
                onChange={(e) => setBranchForm((f) => ({ ...f, rawAddress: e.target.value }))}
              />
            </FormField>
            <OrgDraftStatusBar draft={branchDraft} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBranchDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addBranchMutation.isPending}>
                Add Branch
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Legal Entity"
        description={`Delete "${deleteTarget?.legalName ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
          }
        }}
      />
    </PageShell>
  );
}
