import { useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { activateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useActivateJobFamily';
import { createJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useCreateJobFamily';
import { deactivateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useDeactivateJobFamily';
import { deleteJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useDeleteJobFamily';
import { getJobFamilyQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useGetJobFamily';
import { searchJobFamiliesQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useSearchJobFamilies';
import { updateJobFamilyMutationOptions } from '@/core/api/generated/hooks/jobFamilies/useUpdateJobFamily';
import type { JobFamilySummaryResponse } from '@/core/api/generated/types/JobFamilySummaryResponse';
import { createJobFamilyBodySchema } from '@/core/api/generated/zod/jobFamilies/createJobFamilySchema';
import { updateJobFamilyBodySchema } from '@/core/api/generated/zod/jobFamilies/updateJobFamilySchema';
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

interface JobFamilyFormState {
  code: string;
  name: string;
  intlName: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: JobFamilyFormState = {
  code: '',
  name: '',
  intlName: '',
  description: '',
  isActive: true,
};

const CASL_SUBJECT = 'JobFamily';
const API_PREFIX = '/api/v1/organizations/job-families';
const REQUIRED_FIELDS = ['code', 'name', 'intlName'] as const;
const messages = orgCrudMessages('Job family');

function toFormState(item: JobFamilySummaryResponse): JobFamilyFormState {
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    description: item.description ?? '',
    isActive: item.isActive,
  };
}

export default function JobFamiliesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;
  const [deleteTarget, setDeleteTarget] = useState<JobFamilySummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchJobFamiliesQueryOptions({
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
    ...scopedQueryOptions(scope, getJobFamilyQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const serverEditValues = useMemo<JobFamilyFormState | null>(() => {
    const detail = detailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return toFormState(detail);
  }, [editingRefId, detailQuery.data]);

  const draft = useOrgAutoDraft<JobFamilyFormState>({
    draftKey: 'job-family',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved job family draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createJobFamilyMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateJobFamilyMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteJobFamilyMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const activateMutation = useMutation({
    ...activateJobFamilyMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateJobFamilyMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const fields = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const result = validateWithZod(updateJobFamilyBodySchema, fields, REQUIRED_FIELDS);
      if (!result.success) return dialog.setErrors(result.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const result = validateWithZod(
        createJobFamilyBodySchema,
        { ...fields, isActive: form.isActive },
        REQUIRED_FIELDS,
      );
      if (!result.success) return dialog.setErrors(result.errors);
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? [];
  const { mutate: activateFamily } = activateMutation;
  const { mutate: deactivateFamily } = deactivateMutation;

  const columns = useMemo<ColumnDef<JobFamilySummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      orgNameColumn('Job Family'),
      orgDescriptionColumn(),
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <OrgRowActions
          subject={CASL_SUBJECT}
          isActive={item.isActive}
          onEdit={() => openEdit(item.refId, toFormState(item))}
          onToggleActive={() =>
            item.isActive
              ? deactivateFamily({ path: { refId: item.refId } })
              : activateFamily({ path: { refId: item.refId } })
          }
          onDelete={() => setDeleteTarget(item)}
        />
      )),
    ],
    [activateFamily, deactivateFamily, openEdit],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Define job family categories used to organize jobs across the tenant."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} families`}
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
                New Job Family
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Job Families">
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
          emptyIcon="FolderTree"
          emptyTitle="No job families"
          emptyDescription="Create job families (e.g. Engineering, Finance, Operations)."
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Job Family' : 'Create Job Family'}
        description="Define a job family category for classifying jobs."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={detailQuery.isLoading}
      >
        <OrgTextField
          label="Code"
          required
          error={dialog.errors.code}
          value={form.code}
          onChange={(value) => setField('code', value)}
          placeholder="ENG"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
            placeholder="Engineering"
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
            placeholder="Engineering"
          />
        </div>

        <OrgTextareaField
          label="Description"
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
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
        entityLabel="Job Family"
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}
