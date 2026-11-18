import { useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { activateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useActivateOrganizationUnitType';
import { createOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useCreateOrganizationUnitType';
import { deactivateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useDeactivateOrganizationUnitType';
import { deleteOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useDeleteOrganizationUnitType';
import { getOrganizationUnitTypeQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useGetOrganizationUnitType';
import { searchOrganizationUnitTypesQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useSearchOrganizationUnitTypes';
import { updateOrganizationUnitTypeMutationOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useUpdateOrganizationUnitType';
import type { OrganizationUnitTypeSummaryResponse } from '@/core/api/generated/types/OrganizationUnitTypeSummaryResponse';
import { createOrganizationUnitTypeBodySchema } from '@/core/api/generated/zod/organizationUnitTypes/createOrganizationUnitTypeSchema';
import { updateOrganizationUnitTypeBodySchema } from '@/core/api/generated/zod/organizationUnitTypes/updateOrganizationUnitTypeSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgDeleteDialog,
  orgDescriptionColumn,
  OrgFormDialog,
  OrgHeaderMeta,
  orgNameColumn,
  OrgRowActions,
  orgStatusColumn,
  OrgSwitchField,
  OrgTextareaField,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import { clampGridPageSize, OrgDataTable } from '@/modules/organization/components/org-data-table';
import {
  emptyToNull,
  OrgCopyLinkButton,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgFormDialog } from '@/modules/organization/hooks/use-org-form-dialog';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  orgCrudMessages,
  useOrgMutationHandlers,
} from '@/modules/organization/hooks/use-org-mutation-handlers';
import { scopedQueryOptions } from '@/modules/organization/hooks/use-org-query';
import { useOrgStatusFilter } from '@/modules/organization/hooks/use-org-status-filter';

interface UnitTypeFormState {
  code: string;
  name: string;
  intlName: string;
  level: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: UnitTypeFormState = {
  code: '',
  name: '',
  intlName: '',
  level: '1',
  description: '',
  isActive: true,
};

const CASL_SUBJECT = 'OrganizationUnitType';
const API_PREFIX = '/api/v1/organizations/unit-types';
const REQUIRED_FIELDS = ['code', 'name', 'intlName'] as const;
const messages = orgCrudMessages('Organization unit type');

function toFormState(item: OrganizationUnitTypeSummaryResponse): UnitTypeFormState {
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    level: String(item.level),
    description: item.description ?? '',
    isActive: item.isActive,
  };
}

export default function UnitTypesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  const { isActiveParam, tableFilter } = useOrgStatusFilter(search, applyFilterPatch);
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
  });
  const { form, setField, editingRefId, isEditing } = dialog;
  const [deleteTarget, setDeleteTarget] = useState<OrganizationUnitTypeSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitTypesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          IsActive: isActiveParam,
        },
      }),
    ),
  );

  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitTypeQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const serverEditValues = useMemo<UnitTypeFormState | null>(() => {
    const detail = detailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return toFormState(detail);
  }, [editingRefId, detailQuery.data]);

  const draft = useOrgAutoDraft<UnitTypeFormState>({
    draftKey: 'unit-type',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved unit type draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createOrganizationUnitTypeMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateOrganizationUnitTypeMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteOrganizationUnitTypeMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const activateMutation = useMutation({
    ...activateOrganizationUnitTypeMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateOrganizationUnitTypeMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numericLevel = Number(form.level);
    const fields = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      level: Number.isNaN(numericLevel) ? 0 : numericLevel,
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const result = validateWithZod(updateOrganizationUnitTypeBodySchema, fields, REQUIRED_FIELDS);
      if (!result.success) return dialog.setErrors(result.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const result = validateWithZod(
        createOrganizationUnitTypeBodySchema,
        { ...fields, isActive: form.isActive },
        REQUIRED_FIELDS,
      );
      if (!result.success) return dialog.setErrors(result.errors);
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? [];
  const { mutate: activateUnitType } = activateMutation;
  const { mutate: deactivateUnitType } = deactivateMutation;
  const { openEdit } = dialog;

  const columns = useMemo<ColumnDef<OrganizationUnitTypeSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      orgNameColumn('Name'),
      {
        accessorKey: 'level',
        header: 'Level',
        cell: ({ row }) => (
          <Badge variant="outline" className="tabular">
            Level {String(row.original.level)}
          </Badge>
        ),
      },
      orgDescriptionColumn(),
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <OrgRowActions
          subject={CASL_SUBJECT}
          isActive={item.isActive}
          onEdit={() => openEdit(item.refId, toFormState(item))}
          onToggleActive={() =>
            item.isActive
              ? deactivateUnitType({ path: { refId: item.refId } })
              : activateUnitType({ path: { refId: item.refId } })
          }
          onDelete={() => setDeleteTarget(item)}
        />
      )),
    ],
    [activateUnitType, deactivateUnitType, openEdit, setDeleteTarget],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Define organization unit types and hierarchy levels used when creating organization units."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} types`}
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
                New Unit Type
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Organization Unit Types">
        <OrgDataTable
          data={items}
          columns={columns}
          search={{
            value: keyword,
            onChange: setKeyword,
            placeholder: 'Search code or name…',
          }}
          filters={[tableFilter]}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="Layers"
          emptyTitle="No unit types"
          emptyDescription="Create your first organization unit type (e.g. Company, Division, Department)."
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Unit Type' : 'Create Unit Type'}
        description={
          isEditing && detailQuery.data
            ? `Editing ${detailQuery.data.code} · ${detailQuery.data.name}`
            : 'Define a reusable organization unit type and hierarchy level.'
        }
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={detailQuery.isLoading}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Code"
            required
            error={dialog.errors.code}
            value={form.code}
            onChange={(value) => setField('code', value)}
            placeholder="DEPT"
          />
          <OrgTextField
            label="Hierarchy Level"
            required
            error={dialog.errors.level}
            type="number"
            min={1}
            value={form.level}
            onChange={(value) => setField('level', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
            placeholder="Department"
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
            placeholder="Department"
          />
        </div>

        <OrgTextareaField
          label="Description"
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
          placeholder="Optional description…"
        />

        {!isEditing ? (
          <OrgSwitchField
            checked={form.isActive}
            onCheckedChange={(checked) => setField('isActive', checked)}
          />
        ) : null}
      </OrgFormDialog>

      <OrgDeleteDialog
        target={deleteTarget}
        entityLabel="Organization Unit Type"
        note="This cannot be undone."
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}
