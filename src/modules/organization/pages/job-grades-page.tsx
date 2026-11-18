import { useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { activateJobGradeMutationOptions } from '@/core/api/generated/hooks/jobGrades/useActivateJobGrade';
import { createJobGradeMutationOptions } from '@/core/api/generated/hooks/jobGrades/useCreateJobGrade';
import { deactivateJobGradeMutationOptions } from '@/core/api/generated/hooks/jobGrades/useDeactivateJobGrade';
import { deleteJobGradeMutationOptions } from '@/core/api/generated/hooks/jobGrades/useDeleteJobGrade';
import { getJobGradeQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGrade';
import { getJobLevelCategoriesQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobLevelCategories';
import { searchJobGradesQueryOptions } from '@/core/api/generated/hooks/jobGrades/useSearchJobGrades';
import { updateJobGradeMutationOptions } from '@/core/api/generated/hooks/jobGrades/useUpdateJobGrade';
import type { JobGradeSummaryResponse } from '@/core/api/generated/types/JobGradeSummaryResponse';
import { createJobGradeBodySchema } from '@/core/api/generated/zod/jobGrades/createJobGradeSchema';
import { updateJobGradeBodySchema } from '@/core/api/generated/zod/jobGrades/updateJobGradeSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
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
  FormField,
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

interface JobGradeFormState {
  code: string;
  name: string;
  intlName: string;
  rankOrder: string;
  category: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: JobGradeFormState = {
  code: '',
  name: '',
  intlName: '',
  rankOrder: '1',
  category: '',
  description: '',
  isActive: true,
};

const CASL_SUBJECT = 'JobGrade';
const API_PREFIX = '/api/v1/organizations/job-grades';
const REQUIRED_FIELDS = ['code', 'name', 'intlName'] as const;
const messages = orgCrudMessages('Job grade');

/** `category` is only present on the detail response, so the summary row passes it separately. */
function toFormState(
  item: Pick<JobGradeSummaryResponse, 'code' | 'name' | 'intlName' | 'rankOrder' | 'description' | 'isActive'>,
  category: string | null | undefined,
): JobGradeFormState {
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    rankOrder: String(item.rankOrder),
    category: category ?? '',
    description: item.description ?? '',
    isActive: item.isActive,
  };
}

export default function JobGradesPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  const [deleteTarget, setDeleteTarget] = useState<JobGradeSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchJobGradesQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          IsActive: isActiveParam,
        },
      }),
    ),
  );

  const categoriesQuery = useQuery(scopedQueryOptions(scope, getJobLevelCategoriesQueryOptions()));

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getJobGradeQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const serverEditValues = useMemo<JobGradeFormState | null>(() => {
    const detail = detailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return toFormState(detail, detail.category);
  }, [editingRefId, detailQuery.data]);

  const draft = useOrgAutoDraft<JobGradeFormState>({
    draftKey: 'job-grade',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved job grade draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createJobGradeMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateJobGradeMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteJobGradeMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const activateMutation = useMutation({
    ...activateJobGradeMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateJobGradeMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numericRank = Number(form.rankOrder);
    const fields = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      rankOrder: Number.isNaN(numericRank) ? 0 : numericRank,
      category: emptyToNull(form.category),
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const result = validateWithZod(updateJobGradeBodySchema, fields, REQUIRED_FIELDS);
      if (!result.success) return dialog.setErrors(result.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: result.data });
    } else {
      const result = validateWithZod(
        createJobGradeBodySchema,
        { ...fields, isActive: form.isActive },
        REQUIRED_FIELDS,
      );
      if (!result.success) return dialog.setErrors(result.errors);
      createMutation.mutate({ body: result.data });
    }
  };

  const items = listQuery.data?.items ?? [];
  const categories = categoriesQuery.data ?? [];
  const { mutate: activateGrade } = activateMutation;
  const { mutate: deactivateGrade } = deactivateMutation;
  const loadedDetail = detailQuery.data;

  const columns = useMemo<ColumnDef<JobGradeSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      orgNameColumn('Grade / Level'),
      {
        accessorKey: 'rankOrder',
        header: 'Rank Order',
        cell: ({ row }) => (
          <Badge variant="outline" className="tabular">
            Rank {String(row.original.rankOrder)}
          </Badge>
        ),
      },
      orgDescriptionColumn(),
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <OrgRowActions
          subject={CASL_SUBJECT}
          isActive={item.isActive}
          onEdit={() =>
            openEdit(item.refId, toFormState(item, loadedDetail?.refId === item.refId ? loadedDetail.category : ''))
          }
          onToggleActive={() =>
            item.isActive
              ? deactivateGrade({ path: { refId: item.refId } })
              : activateGrade({ path: { refId: item.refId } })
          }
          onDelete={() => setDeleteTarget(item)}
        />
      )),
    ],
    [activateGrade, deactivateGrade, openEdit, loadedDetail],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Define job grades and rank orders used as default levels on Jobs and Positions."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} grades`}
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
                New Job Grade
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Job Grades">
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
          emptyIcon="Award"
          emptyTitle="No job grades"
          emptyDescription="Create job grades (e.g. G1, M1, VP) to classify jobs and positions."
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Job Grade' : 'Create Job Grade'}
        description={
          isEditing && loadedDetail
            ? `Editing ${loadedDetail.code} · ${loadedDetail.name}`
            : 'Define a job grade / level and its rank order.'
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
            placeholder="G5"
          />
          <OrgTextField
            label="Rank Order"
            required
            error={dialog.errors.rankOrder}
            type="number"
            min={1}
            value={form.rankOrder}
            onChange={(value) => setField('rankOrder', value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
            placeholder="Senior Specialist"
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
            placeholder="Senior Specialist"
          />
        </div>

        <FormField label="Level Category" error={dialog.errors.category}>
          <Select value={form.category} onChange={(e) => setField('category', e.target.value)}>
            <option value="">None</option>
            {categories.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.displayName}
              </option>
            ))}
          </Select>
        </FormField>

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
        entityLabel="Job Grade"
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}
